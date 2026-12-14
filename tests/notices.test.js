import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../src/data/seed.js'
import {day, forUser, notificationsFor, recipients} from '../src/services/model.js'
import {calendarItems} from '../src/services/activities.js'
import {sampleNotices} from '../src/services/extract.js'
import {createDraft, deleteNotice, matchingClasses, saveNotice} from '../src/services/notices.js'

function fixture() {
  const db = seed()
  const account = name => db.users.find(u => u.id === name)
  const faculty = account('faculty')
  const student = account('charan')
  const text = sampleNotices()[0].text
  const {form} = createDraft(db, faculty, text, true)
  return {db, account, faculty, student, text, form}
}

test('a reviewed IT circular produces a single synchronized task visible only to its section', () => {
  const {db, faculty, student, form, account} = fixture()
  const assigned = matchingClasses(db, faculty, form)
  assert.equal(form.year, 3)
  assert.equal(form.deptId, student.deptId)
  assert.deepEqual(assigned.map(c => c.section).sort(), ['A', 'B'])
  assert.throws(() => saveNotice(db, faculty, form), /assigned section/)
  form.classIds = [assigned.find(c => c.section === 'A').id]
  const notice = saveNotice(db, faculty, form)
  const view = forUser(db, student)
  const isNew = row => row.id === notice.id
  const task = view.tasks.find(isNew)
  assert.equal(task.status, 'Pending')
  assert.equal(task.action, 'Submit project abstract')
  assert.ok(view.announcements.some(isNew))
  const entries = calendarItems({db, user: student, ...view}).filter(isNew)
  assert.equal(entries.length, 1)
  assert.equal(entries[0].type, 'task')
  assert.equal(entries[0].date, day(7))
  assert.equal(entries[0].time, '17:00')
  assert.deepEqual(notificationsFor(view, student).filter(n => n.ref === notice.id).map(n => n.label).sort(),
    ['New announcement', 'New task assigned'])
  for (const excluded of [account('cse'), account('other'), db.users.find(u => u.classId === assigned.find(c => c.section === 'B').id)]) {
    const other = forUser(db, excluded)
    assert.ok(!other.announcements.some(isNew) && !other.tasks.some(isNew))
  }

  notice.progress[student.id] = 'Completed'
  const reloaded = JSON.parse(JSON.stringify(db))
  const published = forUser(reloaded, faculty).announcements.find(isNew)
  const completed = recipients(reloaded, published).filter(s => published.progress[s.id] === 'Completed')
  assert.deepEqual(completed.map(s => s.id), [student.id])
})

test('editing keeps submissions, changes reminders and deleting clears projections and bookmarks', () => {
  const {db, faculty, student, form} = fixture()
  form.classIds = [student.classId]
  const notice = saveNotice(db, faculty, form)
  notice.progress[student.id] = 'Completed'
  student.read.push(notice.id)
  student.saved.push(notice.id)
  saveNotice(db, faculty, {...form, title: 'Revised abstract deadline', deadline: day(9)}, notice)
  const view = forUser(db, student)
  assert.ok(!student.read.includes(notice.id))
  assert.ok(notificationsFor(view, student).some(n => n.ref === notice.id && n.label === 'Announcement updated'))
  assert.equal(view.tasks.find(t => t.noticeId === notice.id).status, 'Completed')
  assert.equal(calendarItems({...view, user: student, db}).find(i => i.id === notice.id).date, day(9))
  assert.throws(() => deleteNotice(db, student, notice.id), /cannot delete/)
  deleteNotice(db, faculty, notice.id)
  assert.ok(!student.saved.includes(notice.id))
  assert.ok(!forUser(db, student).tasks.some(t => t.noticeId === notice.id))
})

test('publisher permissions prevent cross-department, cross-organization and unassigned class posts', () => {
  const {db, account, faculty, student, text, form} = fixture()
  const dept = account('dept')
  const deptForm = createDraft(db, dept, text, true).form
  assert.equal(deptForm.deptId, dept.deptId)
  assert.throws(() => saveNotice(db, dept, {...deptForm, deptId: ''}), /department/)
  assert.throws(() => saveNotice(db, dept, {...deptForm, deptId: account('cse').deptId}), /department/)
  assert.throws(() => saveNotice(db, faculty, {...form, classIds: [account('cse').classId]}), /sections/)
  assert.throws(() => saveNotice(db, account('lakeadmin'), form), /cannot publish/)
  assert.throws(() => saveNotice(db, student, form), /cannot publish/)
  assert.throws(() => saveNotice(db, account('coord'), form), /cannot assign/)
  const notice = saveNotice(db, dept, deptForm)
  assert.ok(recipients(db, notice).every(s => s.deptId === dept.deptId))
  assert.throws(() => saveNotice(db, account('org'), deptForm, notice), /cannot publish/)
})

test('future posts are visible to their author before students and unsafe or invalid inputs are rejected', () => {
  const {db, faculty, student, form} = fixture()
  form.classIds = [student.classId]
  form.publishDate = day(1)
  const notice = saveNotice(db, faculty, form)
  assert.ok(forUser(db, faculty).announcements.some(n => n.id === notice.id))
  assert.ok(!forUser(db, student).announcements.some(n => n.id === notice.id))
  assert.throws(() => saveNotice(db, faculty, {...form, deadline: day()}), /precede/)
  assert.throws(() => saveNotice(db, faculty, {...form, deadline: ''}), /date/)
  assert.throws(() => saveNotice(db, faculty, {...form, time: '26:30'}), /valid time/)
  assert.throws(() => saveNotice(db, faculty, {...form, link: 'javascript:void(0)'}), /HTTPS/)
})

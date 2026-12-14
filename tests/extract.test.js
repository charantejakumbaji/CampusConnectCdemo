import test from 'node:test'
import assert from 'node:assert/strict'
import {extractNotice, readCircular, sampleNotices} from '../src/services/extract.js'

const departments = [
  {id: 'd1', code: 'IT', name: 'Information Technology'},
  {id: 'd2', code: 'CSE', name: 'Computer Science and Engineering'},
  {id: 'd3', code: 'ME', name: 'Mechanical Engineering'},
]
const reference = new Date(2026, 11, 28, 18, 30)
const parse = text => extractNotice(text, departments, reference)

test('the mentor example yields the intended audience, title, task and local deadline', () => {
  const notice = 'All third-year IT students must submit their minor project abstracts on or before December 20, 2026, by 5 PM.'
  assert.deepEqual(parse(notice), {
    title: 'Minor Project Abstract Submission',
    action: 'Submit project abstract',
    category: 'Academic',
    deptId: 'd1', year: 3, section: '',
    date: '2026-12-20', time: '17:00',
  })
})

test('sample circulars stay useful across years', () => {
  const [project, workshop, scholarship] = sampleNotices(reference).map(s => parse(s.text))
  assert.equal(project.date, '2027-01-04')
  assert.equal(workshop.section, 'A')
  assert.equal(workshop.time, '14:30')
  assert.equal(scholarship.category, 'Scholarship')
  assert.equal(scholarship.time, '12:00')
  for (const sample of [project, workshop, scholarship]) {
    assert.equal(sample.deptId, 'd1')
    assert.ok(sample.date > '2026-12-28')
    assert.ok(sample.action)
  }
})

test('a subject line, numbered year, section and Indian numeric deadline work together', () => {
  const result = parse('Subject: Lab assignment\nCSE 2nd year, Sec. B: Upload your lab records by 31/12/2026 at 15:30.')
  assert.equal(result.title, 'Lab assignment')
  assert.equal(result.action, 'Upload lab records')
  assert.equal(result.category, 'Assignment')
  assert.equal(result.deptId, 'd2')
  assert.equal(result.year, 2)
  assert.equal(result.section, 'B')
  assert.equal(result.date, '2026-12-31')
  assert.equal(result.time, '15:30')
})

test('invalid or missing dates need manual review and "it" is not a department', () => {
  const result = parse('Submit it by February 30, 2027.')
  assert.equal(result.date, '')
  assert.equal(result.deptId, '')
  assert.equal(parse('Send it to me.').deptId, '')
  assert.equal(parse('Holiday declared').action, '')
  assert.equal(parse('Exam registration open').date, '')
})

test('relative dates, day-first dates, date rollover and explicit deadlines', () => {
  assert.equal(parse('Due tomorrow at 12 AM').time, '00:00')
  assert.equal(parse('Due tomorrow at noon').date, '2026-12-29')
  assert.equal(parse('Due on 5th Jan').date, '2027-01-05')
  assert.equal(parse('Issued 2026-12-15. Submit by January 10, 2027, by 9 AM.').date, '2027-01-10')
  assert.equal(parse('Information Technology III year').year, 3)
  assert.equal(parse('Information Technology III year').deptId, 'd1')
})

test('deadline time takes precedence over an event start time', () => {
  const result = parse('Please attend the seminar at 10 AM. Register by 2:30 PM on 20 December, 2026.')
  assert.equal(result.action, 'Register')
  assert.equal(result.time, '14:30')
  assert.equal(result.date, '2026-12-20')
})

test('local circular import reads text and rejects oversized, empty or unsupported files', async () => {
  const [sample] = sampleNotices(reference)
  const text = await readCircular(new File([sample.text], 'project.txt'))
  assert.equal(parse(text).action, 'Submit project abstract')
  await assert.rejects(readCircular(new File([' '], 'empty.md')), /No selectable text/)
  await assert.rejects(readCircular(new File(['A'.repeat(8001)], 'long.txt')), /8,000/)
  await assert.rejects(readCircular(new File(['invalid'], 'photo.jpg')), /Choose/)
})

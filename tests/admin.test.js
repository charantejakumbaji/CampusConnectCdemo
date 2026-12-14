import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from '../src/data/seed.js'
import {forUser} from '../src/services/model.js'
import {submitRequest, saveRecord, removeRecord, decideRequest, mayReview} from '../src/services/admin.js'

const findUser = (db, id) => db.users.find(user => user.id === id)

test('Only an authorized reviewer can approve a pending request, exactly once', () => {
  const db = seed()
  const dept = findUser(db, 'dept')
  const platform = findUser(db, 'platform')
  assert.throws(() => decideRequest(db, dept, 'req1', true))
  assert.throws(() => decideRequest(db, platform, 'req0', true))
  assert.throws(() => decideRequest(db, findUser(db, 'lakeadmin'), 'req0', true))
  decideRequest(db, dept, 'req0', true)
  assert.equal(db.users.at(-1).roll, '24071A1244')
  assert.equal(db.users.at(-1).classId, 'd03A')
  assert.throws(() => decideRequest(db, findUser(db, 'org'), 'req0', true))
})

test('New institution, class, staff, and student stay isolated from the other campuses', () => {
  const db = seed()
  decideRequest(db, findUser(db, 'platform'), 'req1', true)
  const admin = db.users.at(-1)
  const orgId = admin.orgId
  assert.equal(admin.role, 'org')
  assert.equal(db.orgs[0].code, 'ORG-0003')
  assert.equal(orgId, db.orgs[0].id)
  assert.equal(forUser(db, admin).announcements.length, 0)

  saveRecord(db, admin, 'department', {name:'Information Technology',code:'IT'})
  const deptId = db.departments.at(-1).id
  saveRecord(db, admin, 'section', {deptId,year:'3',section:'a'})
  const classId = db.classes.at(-1).id
  assert.match(db.classes.at(-1).code, /^ORG-0003-IT-\d{4}-A$/)
  const profile = {name:'Dr. Meera Modi',email:'meera@deccanhills.example',deptId,classIds:[classId]}
  assert.throws(() => saveRecord(db, findUser(db, 'org'), 'faculty', profile))
  saveRecord(db, admin, 'faculty', profile)
  const faculty = db.users.at(-1)
  assert.equal(faculty.code, 'ORG-0003-F001')
  assert.deepEqual(faculty.classIds, [classId])
  saveRecord(db, admin, 'dept', {name:'Prof. Renu Jain',email:'renu@deccanhills.example',deptId})
  const dean = db.users.at(-1)
  assert.throws(() => saveRecord(db, dean, 'department', {name:'Cyber Security',code:'CS'}))
  assert.throws(() => saveRecord(db, dean, 'faculty', {...profile,email:'bad@deccanhills.example',classIds:['d03A']}))

  const input = {name:'Student Person',roll:'DHC001',email:'student@deccanhills.example',password:'do-not-save',classId,deptId,orgId}
  assert.throws(() => submitRequest(db, 'student', {...input,email:'student@mail.example'}))
  submitRequest(db, 'student', input)
  assert.ok(!JSON.stringify(db).includes('do-not-save'))
  assert.throws(() => submitRequest(db, 'student', input))
  const request = db.requests[0]
  assert.equal(mayReview(findUser(db, 'dept'), request), false)
  assert.equal(mayReview(dean, request), true)
  decideRequest(db, dean, request.id, true)
  const student = db.users.at(-1)
  assert.equal(student.email, input.email)
  assert.equal(forUser(db, student).announcements.length, 0)
  assert.throws(() => removeRecord(db, dean, 'section', classId))
  assert.throws(() => removeRecord(db, findUser(db, 'dept'), 'student', student.id))
  removeRecord(db, dean, 'student', student.id)
  removeRecord(db, dean, 'faculty', faculty.id)
  removeRecord(db, dean, 'section', classId)
  removeRecord(db, admin, 'dept', dean.id)
  removeRecord(db, admin, 'department', deptId)
  assert.ok(!db.departments.some(row => row.id === deptId))
})

test('Club management links a coordinator account and protects published events', () => {
  const db = seed()
  const admin = findUser(db, 'org')
  assert.throws(() => removeRecord(db, admin, 'club', 'club0'))
  saveRecord(db, admin, 'club', {name:'Demo Robotics',description:'Build miniature robots.',type:'Technical',coordinator:'Megha Singh',email:'megha@vnrvjiet.in'})
  const club = db.clubs.at(-1)
  const coordinator = db.users.at(-1)
  assert.equal(coordinator.clubId, club.id)
  saveRecord(db, admin, 'club', {...club,name:'Demo Robotics Updated',coordinator:'Neha Singh',email:'neha@vnrvjiet.in'}, club.id)
  assert.equal(coordinator.name, 'Neha Singh')
  removeRecord(db, admin, 'club', club.id)
  assert.ok(!findUser(db, coordinator.id))
})

test('Organization rejection allows reapplication; a document is represented by its filename', () => {
  const db = seed()
  const platform = findUser(db, 'platform')
  const details = {name:'Arts College',type:'College',domain:'arts.example',website:'arts.example',representative:'Sam Singh',
    phone:'9000000001',address:'Vadodara, GJ',document:{name:'sample.pdf'},email:'admin@arts.example'}
  submitRequest(db, 'org', details)
  assert.equal(db.requests[0].document, 'sample.pdf')
  assert.equal(db.requests[0].website, 'https://arts.example/')
  decideRequest(db, platform, db.requests[0].id, false)
  assert.equal(db.orgs.length, 2)
  submitRequest(db, 'org', details)
  decideRequest(db, platform, db.requests[0].id, true)
  assert.equal(db.orgs[0].code, 'ORG-0003')
})

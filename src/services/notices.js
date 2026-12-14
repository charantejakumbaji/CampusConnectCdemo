import {categories, day, id, priorities} from './model.js'
import {extractNotice} from './extract.js'

export const canPublish = user => ['faculty', 'org', 'dept', 'coordinator'].includes(user.role)
export const canEdit = (user, notice) => canPublish(user) && notice.authorId === user.id && notice.orgId === user.orgId

// The UI and write validation both use the classes visible to the current publisher.
export function matchingClasses(db, user, form) {
  return db.classes.filter(c =>
    c.orgId === user.orgId &&
    (!form.deptId || c.deptId === form.deptId) &&
    (!form.year || c.year === form.year) &&
    (user.role !== 'faculty' || user.classIds?.includes(c.id)) &&
    (user.role !== 'dept' || c.deptId === user.deptId))
}

export function createDraft(db, user, text, analyze) {
  const result = analyze ? extractNotice(text, db.departments.filter(d => d.orgId === user.orgId)) : {}
  const scoped = user.role === 'faculty' || user.role === 'dept'
  const form = {
    orgId: user.orgId, title: result.title || '', description: text, category: result.category || 'Academic',
    priority: 'Medium', publishDate: day(), deadline: result.date || '', time: result.time || '',
    action: user.role !== 'coordinator' ? result.action || '' : '', link: '', attachment: null,
    deptId: scoped ? user.deptId : result.deptId || '', year: result.year || 0, classIds: [],
  }
  const outsideScope = result.deptId && result.deptId !== form.deptId
  if (result.section && !outsideScope) {
    form.classIds = matchingClasses(db, user, form).filter(c => c.section === result.section).map(c => c.id)
  }
  const noMatch = !!(outsideScope || (result.section && !form.classIds.length))
  return {form, noMatch}
}

const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && day(0, value + 'T12:00') === value

export function noticeError(db, user, form, original) {
  if (!canPublish(user) || form.orgId !== user.orgId || (original && !canEdit(user, original))) return 'You cannot publish this announcement.'
  if (!form.title.trim() || !form.description.trim()) return 'Enter a title and description.'
  if (!categories.includes(form.category) || !priorities.includes(form.priority)) return 'Choose a category and priority.'
  if (form.year && (!Number.isInteger(form.year) || form.year < 1 || form.year > 6)) return 'Choose a valid academic year.'
  if (form.deptId && !db.departments.some(d => d.id === form.deptId && d.orgId === user.orgId)) return 'Select an available department.'
  if (user.role === 'dept' && (!user.deptId || form.deptId !== user.deptId)) return 'You can only publish within your department.'
  if (user.role === 'faculty' && !form.classIds.length) return 'Select at least one assigned section for this notice.'
  const allowed = matchingClasses(db, user, form)
  if (form.classIds.some(cid => !allowed.some(c => c.id === cid))) return 'Select sections you can publish to.'
  if (user.role === 'coordinator' && form.action) return 'Club notices cannot assign institutional tasks.'
  if (!validDate(form.publishDate) || (!original && form.publishDate < day())) return 'Choose today or a future publish date.'
  if (form.action && !form.action.trim()) return 'Enter an action or leave the field empty.'
  if ((form.action || form.time || form.deadline) && !validDate(form.deadline)) return 'Choose a date for the task or activity.'
  if (form.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(form.time)) return 'Choose a valid time.'
  if (form.deadline && form.deadline < form.publishDate) return 'The deadline cannot precede the publish date.'
  if (form.link && (!/^https?:\/\//i.test(form.link.trim()) || !URL.canParse(form.link))) return 'Enter an HTTP or HTTPS link.'
  return ''
}

// Verify permissions again on write in case another tab changed a teaching assignment.
export function saveNotice(db, user, form, original) {
  const author = db.users.find(u => u.id === user.id)
  const target = original && db.announcements.find(n => n.id === original.id)
  if (!author || (original && !target)) throw Error('Refresh and choose an available announcement.')
  const error = noticeError(db, author, form, target)
  if (error) throw Error(error)
  const stamp = Math.max(Date.now(), (target?.updatedAt || 0) + 1)
  const fields = {
    title: form.title.trim(), description: form.description.trim(), category: form.category,
    priority: form.priority, publishDate: form.publishDate, deadline: form.deadline, time: form.time,
    action: form.action.trim(), link: form.link.trim(), attachment: form.attachment,
    deptId: form.deptId, year: form.year, classIds: [...form.classIds], updatedAt: stamp,
  }
  if (target) {
    // Preserve submissions through edits to a task's title, description or deadline.
    Object.assign(target, fields)
    if (!target.action) target.progress = {}
    for (const member of db.users) {
      if (member.orgId === author.orgId && member.read?.includes(target.id)) {
        member.read = member.read.filter(item => item !== target.id)
      }
    }
    return target
  }
  const notice = {...fields, id: id(), orgId: author.orgId, authorId: author.id, createdAt: stamp, progress: {}}
  db.announcements.unshift(notice)
  return notice
}

export function deleteNotice(db, user, noticeId) {
  const notice = db.announcements.find(n => n.id === noticeId)
  if (!notice || !canEdit(user, notice)) throw Error('You cannot delete this announcement.')
  db.announcements = db.announcements.filter(n => n.id !== noticeId)
  for (const member of db.users) {
    if (member.orgId !== user.orgId) continue
    member.saved = member.saved?.filter(item => item !== noticeId) || []
    member.read = member.read?.filter(item => item !== noticeId) || []
  }
}

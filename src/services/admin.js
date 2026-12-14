import { id } from './model.js'

function requireValue(condition, message) {
  if (!condition) throw new Error(message)
}

const clean = value => String(value || '').trim()
const emailAddress = value => clean(value).toLowerCase()

function validateName(value) {
  const name = clean(value)
  requireValue(name.length >= 2 && /\p{L}/u.test(name), 'Please enter a name with at least two characters.')
  return name
}

function normalizeWebsite(value) {
  let url
  try {
    const input = clean(value)
    url = new URL(input.includes('://') ? input : 'https://' + input)
  } catch {
    throw new Error('Please enter a valid website address.')
  }
  requireValue(['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') && !url.username && !url.password, 'Please enter a public HTTP or HTTPS website.')
  return url.href
}

function normalizeDomain(value) {
  const domain = emailAddress(value).replace(/^@/, '')
  requireValue(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain), 'Please enter an email domain such as college.edu.')
  return domain
}

// Allocate public IDs independently of the opaque IDs used for relationships.
function nextCode(records, prefix, width = 3) {
  let next = 1
  while (records.some(row => row.code === prefix + String(next).padStart(width, '0'))) next++
  return prefix + String(next).padStart(width, '0')
}

function account(profile) {
  return { id: id(), read: [], seen: [], saved: [], calendar: [], registered: [], classIds: [], ...profile }
}

function validateEmail(db, value, domain, exclude) {
  const email = emailAddress(value)
  requireValue(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Please enter a valid email address.')
  if (domain) requireValue(email.endsWith('@' + domain), `Use an institutional email ending in @${domain}.`)
  const matches = row => row.id !== exclude && emailAddress(row.email) === email
  requireValue(!db.users.some(matches) && !db.requests.some(r => r.status === 'pending' && matches(r)), 'This email already has an account or pending request.')
  return email
}

function studentProfile(db, fields, exclude) {
  const {orgId, deptId, classId} = fields
  const org = db.orgs.find(o => o.id === orgId)
  requireValue(org && db.classes.some(c => c.id === classId && c.orgId === orgId && c.deptId === deptId), 'Select an available class and section.')
  const roll = clean(fields.roll).toUpperCase()
  requireValue(/^[A-Z0-9][A-Z0-9./_-]{2,31}$/.test(roll), 'Enter a valid roll number with 3–32 letters or digits.')
  const matches = row => row.id !== exclude && row.orgId === orgId && row.roll?.toUpperCase() === roll
  requireValue(!db.users.some(matches) && !db.requests.some(r => r.status === 'pending' && matches(r)), 'This roll number is already registered or awaiting review.')
  return {orgId, deptId, classId, roll, name: validateName(fields.name), email: validateEmail(db, fields.email, org.domain, exclude)}
}

// Only profile fields are allowed into a request. Passwords and email codes
// never reach the data store, even if a caller supplies extra form values.
export function registration(db, kind, fields, exclude) {
  if (kind === 'student') return {kind, ...studentProfile(db, fields, exclude)}
  requireValue(kind === 'org', 'Unknown application type.')
  const name = validateName(fields.name)
  const domain = normalizeDomain(fields.domain)
  const matches = row => row.id !== exclude && (row.domain === domain || row.name.toLowerCase() === name.toLowerCase())
  requireValue(!db.orgs.some(matches) && !db.requests.some(r => r.kind === 'org' && r.status === 'pending' && matches(r)), 'This institution or domain is already registered or awaiting review.')
  const phone = clean(fields.phone)
  requireValue(/^\+?[\d\s()-]+$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g, '')), 'Enter a contact number with 7–15 digits.')
  const address = clean(fields.address)
  requireValue(address.length >= 5, 'Please include the college address and city.')
  const document = clean(fields.document?.name || fields.document)
  requireValue(/\.(pdf|jpe?g|png)$/i.test(document), 'Choose a PDF, JPG or PNG verification document.')
  requireValue(fields.type, 'Choose an organization type.')
  return {kind, name, type: fields.type, domain, website: normalizeWebsite(fields.website), phone, address, document,
    representative: validateName(fields.representative), email: validateEmail(db, fields.email, domain, exclude)}
}

export function submitRequest(db, kind, fields) {
  db.requests.unshift({ id: id(), status: 'pending', createdAt: Date.now(), ...registration(db, kind, fields) })
}

export function mayReview(user, request) {
  if (request.kind === 'org') return user.role === 'platform'
  return request.orgId === user.orgId && (user.role === 'org' || (user.role === 'dept' && user.deptId === request.deptId))
}

export function decideRequest(db, user, requestId, approve) {
  const request = db.requests.find(row => row.id === requestId)
  requireValue(request?.status === 'pending' && mayReview(user, request), 'This request cannot be reviewed by this account.')
  if (approve) {
    const {kind, ...profile} = registration(db, request.kind, request, requestId)
    if (kind === 'org') {
      const orgId = id()
      const code = nextCode(db.orgs, 'ORG-', 4)
      const {email, representative} = profile
      db.orgs.unshift({ ...profile, id: orgId, code, city: '' })
      db.users.push(account({orgId, role: 'org', name: representative, code: code + '-A001', email}))
      Object.assign(request, { orgId, code })
    } else {
      db.users.push(account({...profile, code: profile.roll, role: 'student'}))
    }
  }
  Object.assign(request, {status: approve ? 'approved' : 'rejected', reviewedAt: Date.now(), reviewedBy: user.id})
}

const collections = {department:'departments', section:'classes', club:'clubs', faculty:'users', student:'users', dept:'users'}

// Check scope again on write. Hidden tabs and filtered lists alone cannot
// protect a department from changes made through a stale edit form.
function scope(db, user, kind, recordId) {
  const rows = db[collections[kind]]
  const org = db.orgs.find(o => o.id === user.orgId)
  const existing = recordId && rows?.find(o => o.id === recordId)
  const allowed = user.role === 'org' || (user.role === 'dept' && ['student', 'faculty', 'section'].includes(kind))
  requireValue(org && rows && allowed, 'You cannot manage these records.')
  if (recordId) {
    requireValue(existing?.orgId === org.id && (user.role === 'org' || user.deptId === existing.deptId)
      && (rows !== db.users || existing.role === kind), 'Record outside your directory.')
  }
  return {rows, org, existing}
}

export function saveRecord(db, user, kind, fields, recordId) {
  const {rows, org, existing} = scope(db, user, kind, recordId)
  const orgId = org.id
  const deptId = user.role === 'dept' ? user.deptId : fields.deptId
  if (!['department', 'club'].includes(kind)) {
    requireValue(db.departments.some(d => d.orgId === orgId && d.id === deptId), 'Select a department in this institution.')
  }
  const unique = predicate => !rows.some(row => row.orgId === orgId && row.id !== recordId && predicate(row))
  const data = {orgId, id: existing?.id || id()}
  if (kind !== 'section') data.name = validateName(fields.name)
  if (kind === 'department') {
    data.code = existing?.code || clean(fields.code).toUpperCase()
    requireValue(/^[A-Z][A-Z0-9]{0,11}$/.test(data.code), 'Use a short department code such as IT or CSE.')
    requireValue(unique(d => d.code === data.code || d.name.toLowerCase() === data.name.toLowerCase()), 'That department name or code is already in use.')
  } else if (kind === 'section') {
    requireValue(!existing || existing.deptId === deptId, 'Sections cannot be moved to another department.')
    const year = Number(fields.year)
    const section = clean(fields.section).toUpperCase()
    const department = db.departments.find(d => d.id === deptId)
    requireValue(/^[A-Z0-9]{1,8}$/.test(section) && Number.isInteger(year) && year >= 1 && year <= 6, 'Choose an academic year and a short section label such as A.')
    requireValue(unique(c => c.deptId === deptId && c.section === section && c.year === year), 'That class and section already exist.')
    const batch = new Date().getFullYear() - year + 1
    Object.assign(data, {deptId, year, section, code: `${org.code}-${department.code}-${batch}-${section}`})
  } else if (kind === 'club') {
    const description = clean(fields.description)
    requireValue(description && ['Technical','Non-technical'].includes(fields.type), 'Enter a club type and description.')
    requireValue(unique(c => c.name.toLowerCase() === data.name.toLowerCase()), 'This club already exists.')
    Object.assign(data, {description, type: fields.type, code: existing?.code || nextCode(rows, org.code + '-C')})
    const coordinator = db.users.find(u => u.orgId === orgId && u.clubId === data.id && u.role === 'coordinator')
    if (fields.coordinator || fields.email || coordinator) {
      const name = validateName(fields.coordinator)
      const email = validateEmail(db, fields.email, null, coordinator?.id)
      if (coordinator) Object.assign(coordinator, {name, email})
      else db.users.push(account({orgId, name, email, clubId: data.id, role:'coordinator', code: data.code + '-01'}))
    }
  } else if (kind === 'student') {
    const profile = studentProfile(db, {...fields, orgId, deptId}, recordId)
    Object.assign(data, profile, {role:kind, code:profile.roll})
  } else {
    const email = validateEmail(db, fields.email, null, recordId)
    const code = existing?.code || nextCode(rows, org.code + (kind === 'faculty' ? '-F' : '-D'))
    Object.assign(data, {role:kind, email, code, deptId})
    if (kind === 'faculty') {
      data.classIds = fields.classIds || []
      requireValue(data.classIds.every(cid => db.classes.some(c => c.id === cid && c.deptId === deptId && c.orgId === orgId)), 'Only classes in the selected department can be assigned.')
    }
  }
  if (existing) Object.assign(existing, data)
  else rows.push(rows === db.users ? account(data) : data)
}

export function removeRecord(db, user, kind, recordId) {
  const {rows, existing} = scope(db, user, kind, recordId)
  requireValue(existing, 'Select a record to remove.')
  if (kind === 'department') {
    requireValue(![...db.users, ...db.classes, ...db.announcements].some(row => row.deptId === recordId), 'This department still has members, classes or announcements.')
  } else if (kind === 'section') {
    const linked = [...db.users, ...db.announcements, ...db.requests.filter(r => r.status === 'pending')]
    requireValue(!linked.some(r => r.classId === recordId || r.classIds?.includes(recordId)), 'This section still has members, faculty, announcements or pending requests.')
  } else if (kind === 'club') {
    const coordinators = db.users.filter(row => row.clubId === recordId)
    requireValue(!db.events.some(e => e.clubId === recordId) && !db.announcements.some(a => coordinators.some(c => c.id === a.authorId)), 'This club has published events or announcements.')
    db.users = db.users.filter(row => row.clubId !== recordId)
  } else {
    requireValue(!db.announcements.some(n => n.authorId === recordId), 'This account still has published announcements.')
    if (kind === 'student') {
      db.tasks = db.tasks.filter(t => t.userId !== recordId)
      for (const notice of db.announcements) if (notice.progress) delete notice.progress[recordId]
    }
  }
  rows.splice(rows.indexOf(existing), 1)
}

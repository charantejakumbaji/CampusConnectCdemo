// Dates stay in the institution's local calendar, even near a UTC date boundary.
export const id = () => crypto.randomUUID()
export function day(offset = 0, from = new Date()) {
  const d = new Date(from)
  d.setDate(d.getDate() + offset)
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
}
export function formatDate(value, options = {day:'numeric', month:'short', year:'numeric'}) {
  if (!value) return ''
  const d = new Date(typeof value === 'string' && value.length === 10 ? value + 'T12:00:00' : value)
  return isNaN(d) ? '' : d.toLocaleDateString('en-IN',options)
}
export function formatTime(time) {
  if (!time) return ''
  const [h,m] = time.split(':')
  return (h%12 || 12) + ':' + m + (Number(h) >= 12 ? ' PM' : ' AM')
}

export const roleLabels = {
  student:'Student', faculty:'Faculty', coordinator:'Club Coordinator',
  dept:'Department Administrator', org:'Organization Administrator', platform:'Platform Administrator',
}
export const categories = ['Academic','Examination','Placement','Internship','Scholarship','Assignment','Workshop','Hackathon','Technical event','Cultural event','General announcement','Emergency announcement']
export const priorities = ['Low','Medium','High','Urgent']

export function taskStatus(task) {
  if (task.status === 'Completed') return 'Completed'
  if (task.deadline && new Date(task.deadline + 'T' + (task.time || '23:59:59')).getTime() < Date.now()) return 'Overdue'
  return task.status === 'In progress' ? 'In progress' : 'Pending'
}

function inAudience(db, student, notice) {
  if (student.role !== 'student' || student.orgId !== notice.orgId) return false
  if (notice.deptId && student.deptId !== notice.deptId) return false
  if (notice.classIds?.length && !notice.classIds.includes(student.classId)) return false
  return !notice.year || db.classes.some(c => c.id === student.classId && c.year === Number(notice.year))
}
export function recipients(db, notice) {
  return db.users.filter(student => inAudience(db, student, notice))
}

// Both the calendar and task list use this projection. Editing an audience or
// deleting a circular therefore never leaves a detached assignment behind.
export function forUser(db,user) {
  const ownOrg = row => row.orgId === user?.orgId
  const org = db.orgs.find(o=>o.id===user?.orgId)
  if (!org) return {org,announcements:[],events:[],tasks:[],contests:[]}
  const announcements = db.announcements.filter(ownOrg).filter(n => {
    if (n.authorId === user.id || user.role === 'org') return true
    if (n.publishDate > day()) return false
    if (user.role === 'student') return inAudience(db,user,n)
    if (n.deptId && n.deptId !== user.deptId) return false
    if (n.classIds?.length || n.year) {
      return db.classes.some(c => ownOrg(c) && c.deptId === user.deptId &&
        (user.role==='dept' || user.classIds?.includes(c.id)) &&
        (!n.classIds?.length || n.classIds.includes(c.id)) && (!n.year || c.year === +n.year))
    }
    return true
  }).sort((a,b)=>b.createdAt-a.createdAt)
  const tasks = user.role !== 'student' ? [] : [
    ...announcements.filter(n=>n.action).map(n=>({
      ...n,noticeId:n.id,status:n.progress?.[user.id] || 'Pending',userId:user.id,
    })),
    ...db.tasks.filter(t=>ownOrg(t) && t.userId===user.id),
  ].sort((a,b)=>b.createdAt-a.createdAt)
  const byDate = (a,b)=>(a.date+a.time).localeCompare(b.date+b.time)
  return { org, announcements, tasks, events:db.events.filter(ownOrg).sort(byDate), contests:db.contests.filter(ownOrg).sort(byDate) }
}

export function notificationsFor({announcements,tasks,events},user) {
  if (!user) return []
  const list = []
  const add = (item,type,label,key,stamp) => {
    const id = [key,item.id,stamp].join('-')
    list.push({id,ref:item.id,type,label,title:item.title,stamp,seen:user.seen?.includes(id) || false})
  }
  for(const n of announcements) {
    if(n.authorId === user.id) continue
    const changed = n.updatedAt > n.createdAt
    add(n,'notice',changed ? 'Announcement updated' : 'New announcement','notice',n.updatedAt || n.createdAt)
  }
  for(const t of tasks) {
    if (t.noticeId) add(t,'task','New task assigned','assigned',t.createdAt)
    if (user.reminders!==false && t.deadline && t.deadline <= day(2) && !['Completed','Overdue'].includes(taskStatus(t))) {
      add(t,'task','Due ' + (t.deadline===day()?'today':formatDate(t.deadline,{day:'numeric',month:'short'})) + (t.time?' at '+formatTime(t.time):''),'due',new Date(t.deadline+'T'+(t.time||'23:59')).getTime())
    }
  }
  for(const e of events) {
    if (user.reminders!==false && e.date >= day() && (e.date <= day(2) || user.calendar?.includes(e.id) || user.registered?.includes(e.id))) {
      const stamp = new Date(e.date+'T'+e.time).getTime()
      if(stamp >= Date.now()) add(e,'event','Event reminder · '+formatDate(e.date,{month:'short',day:'numeric'})+' at '+formatTime(e.time),'event',stamp)
    }
  }
  return list.sort((a,b)=>Number(a.seen)-Number(b.seen) || Math.abs(a.stamp-Date.now())-Math.abs(b.stamp-Date.now()))
}

// Build calendar entries from their canonical records on every change. A converted
// notice contributes just one deadline, including after its publisher edits it.
export function calendarItems({ db, user, announcements, events, contests, tasks }) {
  const clubs = new Map(db.clubs.map(club => [club.id, club]))
  const assigned = new Map(tasks.filter(task => task.noticeId).map(task => [task.noticeId, task]))
  const entries = []
  for (const notice of announcements) {
    const task = assigned.get(notice.id)
    entries.push({
      id: notice.id, type: task ? 'task' : 'notice', title: notice.title,
      category: notice.category, description: notice.description,
      date: notice.deadline || notice.publishDate, time: notice.time,
      tone: noticeTone(notice.category), pinned: true, status: task?.status,
    })
  }
  for (const task of tasks.filter(t => !t.noticeId)) {
    entries.push({
      id: task.id, type: 'task', date: task.deadline, time: task.time, title: task.title,
      description: task.description, category: 'Personal task', status: task.status, tone: 'purple', pinned: true,
    })
  }
  for (const event of events) {
    const isTechnical = clubs.get(event.clubId)?.type === 'Technical'
    entries.push({
      id: event.id, type: 'event', date: event.date, time: event.time, title: event.title,
      category: isTechnical ? 'Technical club' : 'Non-technical club',
      tone: isTechnical ? 'green' : 'pink', description: event.description, pinned: !!user.calendar?.includes(event.id),
    })
  }
  for (const contest of contests) {
    entries.push({
      id: contest.id, type: 'contest', title: contest.title, date: contest.date, time: contest.time,
      category: 'Coding contest', tone: 'amber', description: contest.description, pinned: true,
    })
  }
  return entries.filter(entry => entry.date).sort((a, b) =>
    a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''))
}

function noticeTone(category) {
  switch (category) {
    case 'Examination':
    case 'Emergency announcement': return 'red'
    case 'Hackathon':
    case 'Technical event':
    case 'Workshop': return 'green'
    case 'Cultural event': return 'pink'
    case 'Placement':
    case 'Internship':
    case 'Scholarship': return 'amber'
    default: return 'blue'
  }
}

// Use local midday to avoid UTC conversion moving a selected day across midnight.
export function shiftDate(date, days = 0, months = 0) {
  const next = new Date(date + 'T12:00')
  if (months) {
    const targetMonth = next.getMonth() + months
    const lastDay = new Date(next.getFullYear(), targetMonth + 1, 0).getDate()
    next.setMonth(targetMonth, Math.min(next.getDate(), lastDay))
  }
  next.setDate(next.getDate() + days)
  return [next.getFullYear(), next.getMonth() + 1, next.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-')
}

export function isPast(date, time = '23:59') {
  return !!date && Date.now() >= new Date(date + 'T' + (time || '23:59') + ':59.999').getTime()
}

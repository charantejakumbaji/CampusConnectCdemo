import { useState } from 'react'
import {
  ArrowUpRight, CalendarDays, Check, ChevronRight, Circle, CircleCheckBig,
  ClipboardCheck, ListChecks, LockKeyhole, Pencil, Plus, School, Search, Trash2,
} from 'lucide-react'
import { useApp } from '../context.jsx'
import { Badge, Empty, Modal, PageHeader } from '../components/UI.jsx'
import { day, formatDate, formatTime, id, priorities, taskStatus } from '../services/model.js'
import './activities.css'

const statusColors = { Pending: 'gray', 'In progress': 'blue', Completed: 'green', Overdue: 'red' }
const priorityColors = { Low: 'green', Medium: 'blue', High: 'amber', Urgent: 'red' }

function dueText(task) {
  if (!task.deadline) return 'No deadline'
  const date = task.deadline === day() ? 'Today' : task.deadline === day(1) ? 'Tomorrow' : formatDate(task.deadline)
  return task.time ? date + ' · ' + formatTime(task.time) : date
}

function useSetStatus(task) {
  const { user, update, toast } = useApp()
  return status => {
    if (user.role !== 'student') return
    const ok = update(db => {
      if (task.noticeId) {
        const notice = db.announcements.find(n => n.id === task.noticeId)
        notice.progress = { ...notice.progress, [user.id]: status }
      } else {
        db.tasks.find(t => t.id === task.id && t.userId === user.id).status = status
      }
    })
    if (ok) toast(status === 'Completed' ? 'Task completed' : 'Task status updated')
    return ok
  }
}

function Source({ task }) {
  return task.noticeId
    ? <span className="cc-task-source"><School size={14}/> Institutional</span>
    : <span className="cc-task-source cc-personal"><LockKeyhole size={13}/> Personal</span>
}

export function TaskRow({ task }) {
  const { open } = useApp()
  const setStatus = useSetStatus(task)
  const status = taskStatus(task)
  const done = status === 'Completed'
  return <div className={'cc-task-row' + (done ? ' cc-complete' : '')}>
    <button className="cc-tick" role="checkbox" aria-checked={done}
      aria-label={(done ? 'Reopen ' : 'Complete ') + task.title}
      title={done ? 'Reopen task' : 'Mark as completed'}
      onClick={() => setStatus(done ? 'Pending' : 'Completed')}>
      {done ? <CircleCheckBig size={22}/> : <Circle size={22}/>}
    </button>
    <button className="cc-task-main" onClick={() => open('task', { id: task.id })}>
      <span className="cc-task-name">
        <strong>{task.title}</strong>
        <span className="cc-meta">
          <Source task={task}/>
          <span className={status === 'Overdue' ? 'cc-late' : ''}><CalendarDays size={14}/>{dueText(task)}</span>
        </span>
      </span>
      <span className="cc-task-tags">
        <span className="cc-priority"><i className={'cc-dot cc-dot-' + priorityColors[task.priority]}/>{task.priority}</span>
        <Badge tone={statusColors[status]}>{status}</Badge>
      </span>
      <ChevronRight size={17} className="cc-row-arrow"/>
    </button>
  </div>
}

function TaskForm({ task, date }) {
  const { user, update, close, toast } = useApp()
  const [error, setError] = useState('')
  function save(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    values.title = values.title.trim()
    values.description = values.description.trim()
    if (!values.title) return setError('Please give your task a title.')
    const ok = update(db => {
      if (task) Object.assign(db.tasks.find(t => t.id === task.id && t.userId === user.id), values)
      else db.tasks.unshift({
        ...values, id: id(), createdAt: Date.now(), userId: user.id, orgId: user.orgId, status: 'Pending',
      })
    })
    if (ok) {
      toast(task ? 'Personal task updated' : 'Personal task added to your calendar')
      close()
    }
  }
  return <Modal title={task ? 'Edit personal task' : 'Add personal task'} onClose={close}
    subtitle="Only you can see this task and its deadline."
    footer={<><button className="btn" onClick={close}>Cancel</button>
      <button className="btn primary" type="submit" form="personal-task"><Check size={16}/>{task ? 'Save changes' : 'Add task'}</button></>}>
    <form id="personal-task" className="form-grid" onSubmit={save}>
      <label className="field span-2">Task title
        <input name="title" autoFocus required maxLength={140} placeholder="e.g. Review DBMS notes" defaultValue={task?.title}/>
      </label>
      <label className="field span-2">Description (optional)
        <textarea name="description" rows={3} maxLength={1800} placeholder="Add a reminder or notes" defaultValue={task?.description}/>
      </label>
      <label className="field">Deadline
        <input name="deadline" type="date" required min="1900-01-01" max="9999-12-31" defaultValue={task?.deadline || date || day()}/>
      </label>
      <label className="field">Time
        <input name="time" type="time" required defaultValue={task?.time || '23:59'}/>
      </label>
      <label className="field span-2">Priority
        <select name="priority" defaultValue={task?.priority || 'Medium'}>{priorities.map(p => <option key={p}>{p}</option>)}</select>
      </label>
      {error && <p className="error span-2" role="alert">{error}</p>}
    </form>
  </Modal>
}

function TaskDetails({ task }) {
  const { user, announcements, open, close, confirm, update, toast, go } = useApp()
  const setStatus = useSetStatus(task)
  const status = taskStatus(task)
  const done = status === 'Completed'
  const source = announcements.find(n => n.id === task.noticeId)
  async function remove() {
    if (!await confirm('Delete this personal task and remove its deadline from your calendar?')) return
    if (update(db => { db.tasks = db.tasks.filter(t => t.userId !== user.id || t.id !== task.id) })) {
      close()
      toast('Personal task deleted')
    }
  }
  return <Modal title={task.title} onClose={close}
    footer={<>
      {!done && <button className="btn" onClick={() => setStatus(task.status === 'In progress' ? 'Pending' : 'In progress')}>
        {task.status === 'In progress' ? 'Move to pending' : 'Start task'}
      </button>}
      <button className="btn primary" onClick={() => { if (setStatus(done ? 'Pending' : 'Completed')) close() }}>
        <CircleCheckBig size={16}/>{done ? 'Reopen task' : 'Mark as completed'}
      </button>
    </>}>
    <div className="cc-stack">
      <div className="cc-wrap"><Source task={task}/><Badge tone={statusColors[status]}>{status}</Badge>
        <Badge tone={priorityColors[task.priority]}>{task.priority} priority</Badge>
      </div>
      {source && source.action !== task.title && <p><strong>{source.action}</strong></p>}
      {(task.description || source?.description) && <p className="cc-description">{task.description || source.description}</p>}
      <div className="cc-date-box"><CalendarDays size={20}/><div>
        <span>Deadline</span><strong>{dueText(task)}</strong>
      </div></div>
      {status === 'Overdue' && <p className="muted">
        {task.status === 'In progress' ? 'In progress. ' : ''}The deadline has passed. You can still complete this task.
      </p>}
      {task.deadline && <button className="btn" onClick={() => go('calendar', { date: task.deadline })}><CalendarDays size={16}/> View on calendar</button>}
      {source
        ? <button className="btn" onClick={() => open('notice', { id: source.id })}>View announcement <ArrowUpRight size={16}/></button>
        : <div className="cc-wrap">
          <button className="btn sm" onClick={() => open('createTask', { id: task.id })}><Pencil size={14}/> Edit task</button>
          <button className="btn ghost sm cc-late" onClick={remove}><Trash2 size={14}/> Delete task</button>
        </div>}
    </div>
  </Modal>
}

export function TaskModals() {
  const { modal, tasks, user } = useApp()
  if (!modal || user?.role !== 'student') return null
  const task = tasks.find(t => t.id === modal.id)
  if (modal.type === 'task' && task) return <TaskDetails task={task}/>
  if (modal.type === 'createTask' && (!modal.id || (task && !task.noticeId))) return <TaskForm task={task} date={modal.date}/>
  return null
}

export default function Tasks() {
  const { tasks, open, params } = useApp()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(params?.status || 'All')
  const [source, setSource] = useState('All tasks')
  const [priority, setPriority] = useState('All priorities')
  const [sort, setSort] = useState('Due date')
  const completed = tasks.filter(t => taskStatus(t) === 'Completed').length
  const filtered = tasks.filter(task => {
    const kind = task.noticeId ? 'Institutional' : 'Personal'
    const text = [task.title, task.description, task.action].join(' ').toLowerCase()
    return (status === 'All' || taskStatus(task) === status) &&
      (source === 'All tasks' || source === kind) &&
      (priority === 'All priorities' || priority === task.priority) && text.includes(query.trim().toLowerCase())
  })
  filtered.sort((a, b) => {
    if (sort === 'Newest first') return b.createdAt - a.createdAt
    if (sort === 'Priority') return priorities.indexOf(b.priority) - priorities.indexOf(a.priority)
    const done = Number(taskStatus(a) === 'Completed') - Number(taskStatus(b) === 'Completed')
    return done || ((a.deadline || 'z') + a.time).localeCompare((b.deadline || 'z') + b.time)
  })
  function reset() {
    setStatus('All')
    setQuery('')
    setPriority('All priorities')
    setSource('All tasks')
  }
  const add = <button className="btn primary" onClick={() => open('createTask')}><Plus size={17}/> Add task</button>
  return <div className="cc-activities">
    <PageHeader title="My Tasks" subtitle="Track assignments and personal deadlines in one place." actions={add}/>
    <div className="card cc-task-board">
      <div className="cc-task-header">
        <div className="cc-progress">
          <ClipboardCheck size={20}/><strong>{completed} of {tasks.length} completed</strong>
          <progress aria-label="Tasks completed" value={completed} max={tasks.length || 1}/>
        </div>
        <div className="cc-filter-bar">
          <label className="cc-search"><Search size={17}/><input type="search" value={query} placeholder="Search tasks" aria-label="Search tasks" onChange={e => setQuery(e.target.value)}/></label>
          <select aria-label="Task source" value={source} onChange={e => setSource(e.target.value)}>
            <option>All tasks</option><option>Institutional</option><option>Personal</option>
          </select>
          <select aria-label="Task priority" value={priority} onChange={e => setPriority(e.target.value)}>
            <option>All priorities</option>{priorities.map(p => <option key={p}>{p}</option>)}
          </select>
          <select aria-label="Sort tasks" value={sort} onChange={e => setSort(e.target.value)}>
            <option>Due date</option><option>Newest first</option><option>Priority</option>
          </select>
        </div>
        <div className="cc-chips">{['All', ...Object.keys(statusColors)].map(s => <button key={s} aria-pressed={status === s}
          onClick={() => setStatus(s)}>{s}<small>{s === 'All' ? tasks.length : tasks.filter(t => taskStatus(t) === s).length}</small></button>)}</div>
      </div>
      {filtered.length ? filtered.map(task => <TaskRow key={task.id} task={task}/>) :
        <Empty icon={ListChecks} title={tasks.length ? 'No matching tasks' : 'Your task list is clear'}
          description={tasks.length ? 'Try another search or adjust the filters.' : 'Create a personal reminder to get started.'}
          action={tasks.length ? <button className="btn" onClick={reset}>Clear filters</button> : add}/>}
    </div>
  </div>
}

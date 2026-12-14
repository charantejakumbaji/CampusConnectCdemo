import { useRef, useState } from 'react'
import {
  Bell, CalendarCheck, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight,
  ClipboardList, Clock3, Plus, Trophy,
} from 'lucide-react'
import { useApp } from '../context.jsx'
import { Badge, PageHeader } from '../components/UI.jsx'
import { day, formatDate, formatTime } from '../services/model.js'
import { calendarItems, shiftDate } from '../services/activities.js'
import './activities.css'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const symbols = { task: ClipboardList, notice: Bell, event: CalendarDays, contest: Trophy }
const kinds = { task: 'Tasks', notice: 'Announcements', event: 'Club events', contest: 'Contests' }
const weekday = date => new Date(date + 'T12:00').getDay()
const startOfWeek = date => shiftDate(date, -weekday(date))
const displayTime = entry => entry.time ? formatTime(entry.time) : 'All day'

function rangeLabel(date, view) {
  if (view === 'Month') return formatDate(date, { month: 'long', year: 'numeric' })
  if (view === 'Day') return formatDate(date)
  const first = startOfWeek(date)
  const last = shiftDate(first, 6)
  const options = { day: 'numeric', month: 'short' }
  if (first.slice(0, 4) !== last.slice(0, 4)) options.year = 'numeric'
  return formatDate(first, options) + ' – ' + formatDate(last)
}

function monthDays(date) {
  const first = date.slice(0, 8) + '01'
  const start = startOfWeek(first)
  const days = new Date(shiftDate(first, -1, 1) + 'T12:00').getDate()
  const cells = Math.ceil((days + weekday(first)) / 7) * 7
  return Array.from({ length: cells }, (_, i) => shiftDate(start, i))
}

function DayCell({ date, selected, entries, choose, weekly }) {
  const { open } = useApp()
  const label = formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })
  return <div className={'cc-cal-cell' + (date === selected ? ' cc-current' : '') +
    (!weekly && date.slice(0, 7) !== selected.slice(0, 7) ? ' cc-outside' : '')}>
    <button className="cc-cal-day" aria-pressed={date === selected} aria-label={label + ', ' + entries.length + ' activities'} onClick={() => choose(date)}>
      <span className={date === day() ? 'cc-today' : ''}>{Number(date.slice(-2))}</span>
      <span className="cc-cal-dots">
        {entries.slice(0, 3).map(entry => <i key={entry.id} className={'cc-dot cc-dot-' + entry.tone}/>)}
      </span>
    </button>
    <div className="cc-cal-previews">
      {entries.slice(0, weekly ? entries.length : 2).map(entry => <button key={entry.id}
        className={'cc-cal-pill cc-tone-' + entry.tone + (entry.status === 'Completed' ? ' cc-done' : '')}
        title={displayTime(entry) + ' · ' + entry.title} onClick={() => open(entry.type, { id: entry.id })}>
        {weekly && <span>{displayTime(entry)}</span>}
        {entry.type === 'event' && entry.pinned && <CalendarCheck size={12}/>}
        {entry.title}
      </button>)}
      {!weekly && entries.length > 2 && <button className="cc-extra" onClick={() => choose(date)}>+{entries.length - 2} more</button>}
    </div>
  </div>
}

function AgendaItem({ entry }) {
  const { open } = useApp()
  const Icon = entry.status === 'Completed' ? CheckCircle2 : symbols[entry.type]
  return <button className="cc-agenda-item" onClick={() => open(entry.type, { id: entry.id })}>
    <span className={'cc-agenda-icon cc-tone-' + entry.tone}><Icon size={17}/></span>
    <span>
      <span className="cc-meta"><Clock3 size={13}/>{displayTime(entry)}</span>
      <strong className={entry.status === 'Completed' ? 'cc-done' : ''}>{entry.title}</strong>
      <span className="cc-wrap"><Badge tone={entry.tone}>{entry.category}</Badge>
        {entry.type === 'event' && entry.pinned && <CalendarCheck size={15} className="cc-added" aria-label="On my calendar"/>}
        {entry.type === 'contest' && <small>Demo</small>}
        {entry.status === 'Completed' && <small>Completed</small>}
      </span>
    </span>
  </button>
}

function CalendarView({ initialDate, initialMine }) {
  const app = useApp()
  const { open, user } = app
  const student = user.role === 'student'
  const [date, setDate] = useState(initialDate)
  const [view, setView] = useState('Month')
  const [kind, setKind] = useState(initialMine ? 'mine' : '')
  const [category, setCategory] = useState('')
  const agenda = useRef(null)
  const all = calendarItems(app)
  const categories = [...new Set(all.map(entry => entry.category))].sort()
  const filtered = all.filter(entry =>
    (!category || entry.category === category) && (!kind || kind === entry.type || (kind === 'mine' && entry.pinned)))
  const byDate = new Map()
  for (const entry of filtered) {
    if (!byDate.has(entry.date)) byDate.set(entry.date, [])
    byDate.get(entry.date).push(entry)
  }
  const selected = byDate.get(date) || []
  const week = view === 'Week'
  const grid = week ? weekdays.map((_, i) => shiftDate(startOfWeek(date), i)) : monthDays(date)
  function choose(next) {
    setDate(next)
    // On small screens the agenda stacks below the grid.
    if (agenda.current.getBoundingClientRect().top >= window.innerHeight - 160)
      agenda.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  function move(direction) {
    setDate(shiftDate(date, view === 'Month' ? 0 : direction * (week ? 7 : 1), view === 'Month' ? direction : 0))
  }
  function reset() {
    setKind('')
    setCategory('')
  }
  const addTask = () => open('createTask', { date })
  return <div className="cc-activities">
    <PageHeader title="Smart Calendar" subtitle="Campus activities, deadlines and personal plans, kept in sync."
      actions={student && <button className="btn primary" onClick={addTask}><Plus size={17}/> Add task</button>}/>
    <div className="cc-filter-bar cc-space">
      <div className="cc-tabs">
        {['Month', 'Week', 'Day'].map(name => <button key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}
      </div>
      <div className="cc-wrap">
        <select aria-label="Calendar activities" value={kind} onChange={e => setKind(e.target.value)}>
          <option value="">All activities</option>
          {student && <option value="mine">My calendar</option>}
          {Object.entries(kinds).map(([value, title]) => (student || value !== 'task') && <option key={value} value={value}>{title}</option>)}
        </select>
        <select aria-label="Calendar category" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        {(category || kind) && <button className="btn sm ghost" onClick={reset}>Clear</button>}
      </div>
    </div>
    {kind === 'mine' && <p className="cc-calendar-note">Campus club events appear here when you register or add them. Academic activities, tasks and contests are always included.</p>}
    <div className={'cc-cal-layout cc-view-' + view.toLowerCase()}>
      <section className="card cc-cal-board">
        <div className="cc-cal-bar">
          <h2 aria-live="polite">{rangeLabel(date, view)}</h2>
          <div className="cc-wrap">
            <button className="btn sm" onClick={() => setDate(day())}>Today</button>
            <button className="icon-btn" aria-label={'Previous ' + view.toLowerCase()} onClick={() => move(-1)}><ChevronLeft size={19}/></button>
            <button className="icon-btn" aria-label={'Next ' + view.toLowerCase()} onClick={() => move(1)}><ChevronRight size={19}/></button>
          </div>
        </div>
        {view !== 'Day' && <>
          <div className="cc-calendar-grid">
            {weekdays.map(label => <div className="cc-weekday" key={label}>{label}</div>)}
            {grid.map(d => <DayCell key={d} date={d} selected={date} choose={choose} entries={byDate.get(d) || []} weekly={week}/>)}
          </div>
          <div className="cc-cal-legend">
            {[['blue', 'Academic & notices'], ['red', 'Exams & urgent'], ['purple', 'Personal'], ['green', 'Technical'], ['pink', 'Cultural'], ['amber', 'Opportunities & contests']].map(([tone, label]) =>
              <span key={tone}><i className={'cc-dot cc-dot-' + tone}/>{label}</span>)}
          </div>
        </>}
      </section>
      <aside className="card cc-agenda" ref={agenda}>
        <div className="cc-agenda-header">
          <div>
            <p className="eyebrow">{date === day() ? 'Today' : formatDate(date, { weekday: 'long' })}</p>
            <h2>{formatDate(date, { month: 'long', day: 'numeric' })}</h2>
          </div>
          {student && <button className="icon-btn" aria-label={'Add task on ' + formatDate(date)} title="Add task on selected date" onClick={addTask}><Plus size={19}/></button>}
        </div>
        {selected.length ? selected.map(entry => <AgendaItem key={entry.id} entry={entry}/>) : <div className="cc-agenda-empty">
          <CalendarDays size={31}/>
          <strong>{kind || category ? 'No matching activities' : 'Nothing scheduled'}</strong>
          {kind || category
            ? <button className="cc-more" onClick={reset}>Clear filters</button>
            : <p>{student ? 'Select another day or add a task.' : 'Select another day to see activities.'}</p>}
        </div>}
      </aside>
    </div>
  </div>
}

export default function Calendar() {
  const { params } = useApp()
  const initialDate = /^\d{4}-\d\d-\d\d$/.test(params?.date) && !isNaN(Date.parse(params.date)) ? params.date : day()
  return <CalendarView key={initialDate + !!params?.mine} initialDate={initialDate} initialMine={!!params?.mine}/>
}

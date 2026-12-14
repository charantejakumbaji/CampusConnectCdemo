import {useEffect, useState} from 'react'
import {
  ArrowLeft, ArrowUpRight, Bookmark, CalendarDays, Check, ChevronRight, ClipboardCheck,
  Download, FileText, MailCheck, Megaphone, Paperclip, Pencil, Plus, Search, Send,
  Sparkles, Trash2, Upload, Users, X,
} from 'lucide-react'
import {useApp} from '../context.jsx'
import {Avatar, Badge, Empty, Modal, PageHeader} from '../components/UI.jsx'
import {categories, day, formatDate, formatTime, priorities, recipients} from '../services/model.js'
import {readCircular, sampleNotices} from '../services/extract.js'
import {canEdit, canPublish, createDraft, deleteNotice, matchingClasses, noticeError, saveNotice} from '../services/notices.js'
import './notices.css'

const department = (db, deptId) => db.departments.find(d => d.id === deptId)?.code || ''
const classLabel = (db, c) => department(db, c.deptId) + ' · Year ' + c.year + ' · Section ' + c.section
const deadlineLabel = n => formatDate(n.deadline) + (n.time ? ' · ' + formatTime(n.time) : '')

function audience(db, n) {
  if (n.classIds?.length) {
    return db.classes.filter(c => n.classIds.includes(c.id)).map(c => classLabel(db, c)).join(', ') || 'Unassigned'
  }
  return [department(db, n.deptId), n.year ? 'Year ' + n.year : ''].filter(Boolean).join(' · ') || 'All students'
}

function NoticeTags({notice}) {
  return <div className="flex flex-wrap items-center gap-2">
    <Badge tone="purple">{notice.category}</Badge>
    {notice.priority === 'High' && <Badge tone="amber">High priority</Badge>}
    {notice.priority === 'Urgent' && <Badge tone="red">Urgent</Badge>}
    {notice.publishDate > day() && <Badge tone="blue">Scheduled</Badge>}
  </div>
}

function SaveNotice({notice}) {
  const {user, toggleSaved} = useApp()
  const saved = user.saved?.includes(notice.id)
  const label = saved ? 'Remove from saved items' : 'Save announcement'
  return <button type="button" className="icon-btn" aria-label={label} title={label} aria-pressed={!!saved}
    onClick={() => toggleSaved(notice.id)}>
    <Bookmark size={18} color={saved ? 'var(--primary)' : undefined} fill={saved ? 'var(--primary)' : 'none'}/>
  </button>
}

function NoticeSummary({notice}) {
  const {db, user, open, markRead} = useApp()
  const own = canEdit(user, notice)
  const author = db.users.find(u => u.id === notice.authorId)
  const unread = !own && !user.read?.includes(notice.id)
  const students = own && notice.action ? recipients(db, notice) : []
  return <article className="notice-summary">
    <div className="notice-summary-body">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <NoticeTags notice={notice}/>
        {unread && <span className="notice-unread">Unread</span>}
      </div>
      <h2><button onClick={() => open('notice', {id: notice.id})}>{notice.title}</button></h2>
      <p>{notice.description}</p>
      <div className="notice-meta">
        <span>{author && <Avatar user={author} size={22}/>}{author?.name || 'Campus office'}</span>
        <span>{formatDate(notice.publishDate)}</span>
        {notice.deadline && <span><CalendarDays size={14}/>{deadlineLabel(notice)}</span>}
        {notice.action && <span className="notice-accent"><ClipboardCheck size={15}/>
          {own
            ? students.filter(s => notice.progress?.[s.id] === 'Completed').length + ' of ' + students.length + ' completed'
            : 'Task assigned'}
        </span>}
        {notice.attachment && <span><Paperclip size={14}/>Attachment</span>}
      </div>
    </div>
    <div className="notice-tools">
      {own && <button title="Edit announcement" aria-label="Edit announcement" className="icon-btn"
        onClick={() => open('createNotice', {id: notice.id})}><Pencil size={17}/></button>}
      {unread && <button className="icon-btn" title="Mark as read" aria-label="Mark as read"
        onClick={() => markRead(notice.id)}><MailCheck size={18}/></button>}
      <SaveNotice notice={notice}/>
    </div>
  </article>
}

export default function Announcements() {
  const {db, user, announcements, open} = useApp()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState('All')
  const publisher = canPublish(user)
  const filtered = announcements.filter(n => {
    if (category && n.category !== category) return false
    if (filter === 'Saved' && !user.saved?.includes(n.id)) return false
    if (filter === 'Unread' && (user.read?.includes(n.id) || n.authorId === user.id)) return false
    if (filter === 'My posts' && n.authorId !== user.id) return false
    if (filter === 'With tasks' && !n.action) return false
    const author = db.users.find(u => u.id === n.authorId)
    return [n.title, n.description, n.action, author?.name, n.category].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  })
  const filteredView = !!query || !!category || filter !== 'All'
  return <>
    <PageHeader title="Announcements" subtitle={publisher ? 'Publish notices, assign tasks and track submissions.' : 'News, deadlines and updates for your classes.'}
      actions={publisher && <button className="btn primary" onClick={() => open('createNotice')}><Plus size={17}/>New announcement</button>}/>
    <section className="card notices">
      <div className="notice-controls">
        <div className="notice-search">
          <Search size={17}/>
          <input type="search" aria-label="Search announcements" placeholder="Search announcements" value={query}
            onChange={e => setQuery(e.target.value)}/>
        </div>
        <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Filter announcements" value={filter} onChange={e => setFilter(e.target.value)}>
          {['All', ...(publisher ? ['My posts'] : []), 'Unread', 'Saved', 'With tasks'].map(f =>
            <option key={f} value={f}>{f === 'All' ? 'All notices' : f}</option>)}
        </select>
      </div>
      {filtered.map(n => <NoticeSummary key={n.id} notice={n}/>)}
      {!filtered.length && <Empty icon={Megaphone} title={filteredView ? 'No matching announcements' : 'No announcements yet'}
        description={filteredView ? 'Try a different search or category.' : 'Your campus notices will appear here.'}
        action={filteredView && <button className="btn" onClick={() => {setQuery(''); setCategory(''); setFilter('All')}}>Clear filters</button>}/>}
    </section>
  </>
}

function NoticeDetail({notice}) {
  const {db, user, open, close, update, confirm, toast, markRead} = useApp()
  const author = db.users.find(u => u.id === notice.authorId)
  const own = canEdit(user, notice)
  const students = own && notice.action ? recipients(db, notice) : []
  const count = students.filter(s => notice.progress?.[s.id] === 'Completed').length
  useEffect(() => {
    if (!own && !user.read?.includes(notice.id)) markRead(notice.id)
  }, [notice.id, user.id])

  async function remove() {
    if (!own || !await confirm('Delete “' + notice.title + '”' + (notice.action ? ' and its assigned task for all recipients?' : '?'))) return
    if (update(draft => deleteNotice(draft, user, notice.id))) {
      close()
      toast('Announcement deleted')
    }
  }

  return <Modal title="Announcement" onClose={close} size="lg" footer={<>
    {own && <button className="btn danger" onClick={remove}><Trash2 size={16}/>Delete</button>}
    <button className="btn" onClick={close}>Close</button>
    {own && <button className="btn primary" onClick={() => open('createNotice', {id: notice.id})}><Pencil size={16}/>Edit announcement</button>}
    {user.role === 'student' && notice.action && <button className="btn primary" onClick={() => open('task', {id: notice.id})}>
      View task<ChevronRight size={16}/></button>}
  </>}>
    <div className="notice-detail">
      <div className="flex justify-between items-center gap-3"><NoticeTags notice={notice}/><SaveNotice notice={notice}/></div>
      <h2>{notice.title}</h2>
      <div className="notice-meta">
        <span>{author && <Avatar user={author} size={24}/>}{author?.name || 'Campus office'}</span>
        <span>{formatDate(notice.publishDate)}</span>
        <span><Users size={15}/>{audience(db, notice)}</span>
      </div>
      <p>{notice.description}</p>
      {(notice.action || notice.deadline) && <div className="notice-highlight">
        {notice.action && <strong><ClipboardCheck size={17}/>{notice.action}</strong>}
        {notice.deadline && <span><CalendarDays size={16}/>{notice.action ? 'Due ' : ''}{deadlineLabel(notice)}</span>}
        {own && notice.action && <div className="notice-progress">
          <progress value={count} max={students.length || 1}/>{count} of {students.length} completed
        </div>}
      </div>}
      {(notice.link || notice.attachment) && <div className="flex flex-wrap gap-3">
        {notice.attachment && <a className="btn sm" href={notice.attachment.url} download={notice.attachment.name}>
          <Download size={16}/><span className="truncate">{notice.attachment.name}</span></a>}
        {notice.link && <a className="btn sm" href={notice.link} target="_blank" rel="noopener noreferrer">
          Open link<ArrowUpRight size={16}/></a>}
      </div>}
    </div>
  </Modal>
}

function ImportNotice({text, setText, onAnalyze, onManual}) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const {modal, close} = useApp()
  const [samples] = useState(() => sampleNotices())
  async function upload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setLoading(true)
    setError('')
    try {
      setText(await readCircular(file))
    } catch (err) {
      setError(err.message || 'Could not read the circular. Paste your text below.')
    } finally {
      setLoading(false)
    }
  }
  return <Modal title={modal.assign ? 'Assign a task' : 'New announcement'} size="lg" onClose={close}
    subtitle="Start from a circular or write your own notice."
    footer={<>
      <button className="btn" onClick={onManual} disabled={loading}><Pencil size={15}/>Write manually</button>
      <button className="btn primary" onClick={onAnalyze} disabled={loading || !text.trim()}><Sparkles size={17}/>Analyze Notice</button>
    </>}>
    <div className="notice-stack">
      <div className="notice-highlight">
        <strong><Sparkles size={17}/>Notice to task <Badge tone="purple">Demo</Badge></strong>
        <p>Local rules suggest a title, audience, action and deadline. Review each field before publishing. No AI model is connected.</p>
      </div>
      <div className="notice-samples">
        <span>Try a sample</span>
        {samples.map(sample => <button key={sample.label} className="btn sm" disabled={loading}
          onClick={() => {setText(sample.text); setError('')}} aria-pressed={text === sample.text}>
          <FileText size={14}/>{sample.label}
        </button>)}
      </div>
      <label className="field">Circular text
        <textarea rows={5} placeholder="Paste an academic notice or choose a sample above…" maxLength={8000}
          value={text} disabled={loading} onChange={e => {setText(e.target.value); setError('')}}/>
      </label>
      <div className="notice-upload">
        <label className="btn sm"><Upload size={15}/>{loading ? 'Reading…' : 'Upload circular'}
          <input className="sr-only" type="file" accept=".txt,.md,.pdf" onChange={upload} disabled={loading}/>
        </label>
        <span>Text PDF, TXT or MD · 4 MB max. Only the text is imported.</span>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  </Modal>
}

function Attachment({file, onChange, setBusy}) {
  const [error, setError] = useState('')
  function choose(e) {
    const selected = e.target.files?.[0]
    e.target.value = ''
    if (!selected) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(selected.type) || selected.size > 512 * 1024) {
      setError('Choose a PDF, PNG, JPG or WebP file under 512 KB.')
      return
    }
    setError('')
    setBusy(true)
    const reader = new FileReader()
    reader.onload = () => onChange({name: selected.name, url: reader.result})
    reader.onerror = () => setError('This file could not be read.')
    reader.onloadend = () => setBusy(false)
    reader.readAsDataURL(selected)
  }
  return <div className="notice-upload">
    {file ? <>
      <Paperclip size={15}/><span className="truncate">{file.name}</span>
      <button type="button" className="icon-btn" title="Remove attachment" aria-label="Remove attachment" onClick={() => onChange(null)}><X size={15}/></button>
    </> : <>
      <label className="btn sm"><Paperclip size={15}/>Attach file
        <input type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={choose}/>
      </label>
      <span>PDF or image · 512 KB max</span>
    </>}
    {error && <p role="alert" className="error">{error}</p>}
  </div>
}

function TargetClasses({form, change}) {
  const {user, db} = useApp()
  const faculty = user.role === 'faculty'
  const locked = user.role === 'dept' || faculty
  const allowed = db.departments.filter(d => d.orgId === user.orgId && (!locked || user.deptId === d.id))
  const classes = matchingClasses(db, user, form)
  const students = faculty && !form.classIds.length ? 0 : recipients(db, form).length
  const count = students + (students === 1 ? ' student' : ' students')
  function toggle(cid) {
    const classIds = form.classIds.includes(cid) ? form.classIds.filter(id => id !== cid) : [...form.classIds, cid]
    change({classIds})
  }
  return <fieldset className="notice-target">
    <div className="flex justify-between items-center flex-wrap gap-2">
      <strong><Users size={16}/>Target audience</strong>
      <Badge tone={students ? 'purple' : 'gray'}>{count}</Badge>
    </div>
    <div className="notice-audience">
      <select value={form.deptId} aria-label="Department" disabled={locked} onChange={e => change({deptId: e.target.value, classIds: []})}>
        {!locked && <option value="">All departments</option>}
        {allowed.map(d => <option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}
      </select>
      <select value={form.year || ''} aria-label="Academic year" onChange={e => change({year: Number(e.target.value), classIds: []})}>
        <option value="">All years</option>
        {['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'].map((year, i) => <option key={year} value={i + 1}>{year} year</option>)}
      </select>
    </div>
    <div className="notice-classes">
      {!faculty && <button type="button" aria-pressed={!form.classIds.length} onClick={() => change({classIds: []})}>
        {!form.classIds.length && <Check size={14}/>}All matching sections
      </button>}
      {classes.map(c => <button type="button" key={c.id} aria-pressed={form.classIds.includes(c.id)} onClick={() => toggle(c.id)}>
        {form.classIds.includes(c.id) && <Check size={14}/>}{classLabel(db, c)}
      </button>)}
    </div>
    {faculty && !form.classIds.length && <p>{classes.length ? 'Choose at least one of your assigned sections.' : 'No assigned sections match. Change the year or ask an administrator to assign a class.'}</p>}
  </fieldset>
}

function NoticeEditor({original}) {
  const {db, user, modal, close, toast, update} = useApp()
  const [text, setText] = useState('')
  const [form, setForm] = useState(original)
  const [busy, setBusy] = useState(false)
  const [reviewed, setReviewed] = useState(false)
  const [error, setError] = useState('')
  const [hint, setHint] = useState('')
  const assignsTasks = user.role !== 'coordinator'

  function start(analyze) {
    const {form: draft, noMatch} = createDraft(db, user, text, analyze)
    setHint(noMatch
      ? 'The detected class is unavailable. Choose an audience you can publish to.'
      : analyze ? 'Local rules filled in a draft. Review the suggested details and choose the audience.' : '')
    setForm(draft)
    setReviewed(false)
    setError('')
  }
  function change(fields) {
    setReviewed(false)
    setError('')
    setForm(previous => ({...previous, ...fields}))
  }
  function input(key) {
    return {value: form[key] || '', onChange: e => change({[key]: e.target.value})}
  }
  function submit(e) {
    e.preventDefault()
    if (busy || !reviewed) return
    const invalid = noticeError(db, user, form, original)
    if (invalid) {
      setError(invalid)
      return
    }
    if (update(draft => saveNotice(draft, user, form, original))) {
      close()
      toast(original ? 'Announcement updated' : form.publishDate > day() ? 'Announcement scheduled'
        : form.action.trim() ? 'Announcement published and task assigned' : 'Announcement published')
    }
  }

  if (!form) return <ImportNotice text={text} setText={setText} onAnalyze={() => start(true)} onManual={() => start(false)}/>
  const actionRequired = modal.assign && assignsTasks
  const hasTask = !!form.action?.trim() || actionRequired
  return <Modal title={original ? 'Edit announcement' : 'Review announcement'} size="lg" onClose={close}
    subtitle={hint || 'Confirm the audience, dates and content before sharing.'}
    footer={<div className="notice-review">
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        <input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)}/>
        I’ve reviewed the details and audience.
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={original ? close : () => {setText(form.description); setForm(null)}}>
          {!original && <ArrowLeft size={15}/>}{original ? 'Cancel' : 'Back'}
        </button>
        <button type="submit" form="notice-editor" className="btn primary" disabled={!reviewed || busy}>
          <Send size={15}/>{original ? 'Save changes' : form.publishDate > day() ? 'Schedule announcement' : 'Publish announcement'}
        </button>
      </div>
    </div>}>
    <form id="notice-editor" className="notice-stack" onSubmit={submit}>
      <label className="field">Title
        <input {...input('title')} placeholder="Announcement title" maxLength={120} required/>
      </label>
      <div className="notice-schedule">
        {assignsTasks && <label className="field">Required action
          <input {...input('action')} placeholder={actionRequired ? 'What should students do?' : 'Leave blank for no task'} required={actionRequired} maxLength={160}/>
        </label>}
        <label className="field">{hasTask ? 'Deadline' : 'Activity date (optional)'}
          <input type="date" {...input('deadline')} required={hasTask || !!form.time} min={form.publishDate}/>
        </label>
        <label className="field">Time
          <input type="time" {...input('time')}/>
        </label>
      </div>
      {hasTask && <span className="notice-assignment"><ClipboardCheck size={15}/>This action creates a student task and a calendar deadline.</span>}
      <TargetClasses form={form} change={change}/>
      <div className="notice-schedule">
        <label className="field">Category
          <select {...input('category')}>{categories.map(c => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="field">Priority
          <select {...input('priority')}>{priorities.map(p => <option key={p}>{p}</option>)}</select>
        </label>
        <label className="field">Publish date
          <input type="date" {...input('publishDate')} required min={original ? undefined : day()}/>
        </label>
      </div>
      <label className="field">Description
        <textarea {...input('description')} placeholder="Share the full notice and instructions" rows={3} maxLength={8000} required/>
      </label>
      <label className="field">External link (optional)
        <input {...input('link')} type="url" placeholder="https://" maxLength={2048}/>
      </label>
      <Attachment file={form.attachment} setBusy={setBusy} onChange={attachment => change({attachment})}/>
    </form>
  </Modal>
}

export function NoticeModals() {
  const {modal, announcements, user} = useApp()
  if (!user || !['createNotice', 'notice'].includes(modal?.type)) return null
  const notice = announcements.find(n => n.id === modal.id)
  if (modal.type === 'notice') return notice ? <NoticeDetail notice={notice}/> : null
  if (!canPublish(user) || (modal.id && (!notice || !canEdit(user, notice)))) return null
  return <NoticeEditor key={modal.id || 'new'} original={notice}/>
}


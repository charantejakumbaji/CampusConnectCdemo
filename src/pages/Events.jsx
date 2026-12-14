import { useState } from 'react'
import {
  ArrowRight, ArrowUpRight, Bookmark, CalendarCheck, CalendarDays, CalendarPlus,
  Camera, Check, Clock3, Code2, Cpu, ExternalLink, Flag, MapPin, Music2, Plus, Rocket,
  Search, Sparkles, Ticket, Trophy, UsersRound,
} from 'lucide-react'
import { useApp } from '../context.jsx'
import { Badge, Empty, Modal, PageHeader } from '../components/UI.jsx'
import { day, formatDate, formatTime, id } from '../services/model.js'
import { isPast } from '../services/activities.js'
import './activities.css'

// A local illustration acts as the banner until a coordinator chooses an image.
const palettes = {
  code: ['#e7e9ff', '#5956d9', '#adacff', '#332e80'],
  robot: ['#ddf4fb', '#2188c5', '#8dd5ed', '#1b456e'],
  arts: ['#fee3ed', '#ce4681', '#f697b7', '#761855'],
  photo: ['#fff0d1', '#f08e33', '#ffcf6e', '#854618'],
  launch: ['#d9f6ec', '#149e87', '#73ddbb', '#14575b'],
  ai: ['#f1e6ff', '#8d50d6', '#c59af4', '#552498'],
}

function clubTheme(name = '') {
  if (/robot|electronics/i.test(name)) return 'robot'
  if (/culture|cultural|art|music|literary/i.test(name)) return 'arts'
  if (/photo|cinema|film/i.test(name)) return 'photo'
  if (/entre|start|business|innovation/i.test(name)) return 'launch'
  if (/\bai\b|machine|intelligence/i.test(name)) return 'ai'
  return 'code'
}

function Illustration({ theme }) {
  const [, main, accent, ink] = palettes[theme]
  const subjects = {
    code: <g transform="rotate(-8 104 80)">
      <rect x="36" y="26" width="125" height="90" rx="12" fill={ink}/>
      <rect x="40" y="22" width="125" height="90" rx="12" fill={main}/>
      <path d="M40 43V34Q40 22 52 22H153Q165 22 165 34V43Z" fill="white"/>
      {[52, 61, 70].map(x => <circle key={x} cx={x} cy="33" r="2.8" fill={accent}/>)}
      <path d="m80 65-14 12 14 12m45-24 14 12-14 12m-16-30-13 36" stroke="white" strokeWidth="6"/>
      <rect x="121" y="93" width="56" height="32" rx="7" fill={ink}/>
      <path d="m132 103 7 6-7 6m14-1h16" stroke="white" strokeWidth="3"/>
    </g>,
    robot: <g transform="rotate(7 100 85)">
      <path d="M100 45V19" strokeWidth="6" stroke={main}/>
      <circle cx="100" cy="19" r="8" fill={ink}/>
      <rect x="29" y="63" width="142" height="37" rx="12" fill={main}/>
      <rect x="43" y="38" width="114" height="83" rx="23" fill={accent}/>
      <rect x="43" y="34" width="114" height="80" rx="23" fill="white"/>
      <rect x="55" y="49" width="90" height="47" rx="18" fill={ink}/>
      <path d="M77 67v10m46-10v10" stroke={accent} strokeWidth="9"/>
      <path d="M92 78q8 9 16 0" stroke="white" strokeWidth="3"/>
    </g>,
    arts: <g transform="rotate(-9 100 80)">
      <circle cx="77" cy="74" r="54" fill={ink}/>
      {[44, 36, 27].map(r => <circle key={r} cx="77" cy="74" r={r} stroke={main} strokeWidth="1.5"/>)}
      <circle cx="77" cy="74" r="20" fill={main}/>
      <circle cx="77" cy="74" r="6" fill="white"/>
      <path d="M120 98V47l46-8v53" stroke={main} strokeWidth="11"/>
      <path d="m119 60 47-8" stroke={main} strokeWidth="8"/>
      <ellipse cx="109" cy="99" rx="17" ry="13" fill={main}/>
      <ellipse cx="155" cy="93" rx="17" ry="13" fill={main}/>
    </g>,
    photo: <g transform="rotate(9 101 80)">
      <path d="M47 58V38H66V57M74 54l7-22h40l8 22" fill={ink}/>
      <rect x="32" y="45" width="134" height="81" rx="15" fill={ink}/>
      <rect x="32" y="42" width="134" height="78" rx="15" fill={main}/>
      <path d="M32 71H166V57Q166 42 151 42H47Q32 42 32 57Z" fill="white"/>
      <circle cx="102" cy="80" r="33" fill="white"/>
      <circle cx="102" cy="80" r="27" fill={ink}/>
      <circle cx="102" cy="80" r="17" fill={main}/>
      <circle cx="95" cy="73" r="7" fill="white"/>
      <circle cx="144" cy="57" r="5" fill={ink}/>
    </g>,
    launch: <g transform="rotate(36 100 73)">
      <path d="M76 75Q52 83 56 119L88 102H112L144 119Q148 83 124 75" fill={ink}/>
      <path d="M84 109Q85 129 100 142Q115 129 116 109" fill="#ffb341"/>
      <path d="M78 103Q56 40 100 7Q144 40 122 103Z" fill="white"/>
      <path d="M79 32Q85 18 100 7Q115 18 121 32M78 99H122L118 111H82" fill={main}/>
      <circle cx="100" cy="60" r="17" fill={main}/>
      <circle cx="100" cy="60" r="11" fill={accent}/>
      <path d="M97 54l-4 5" stroke="white" strokeWidth="4"/>
    </g>,
    ai: <g transform="rotate(-10 100 75)">
      {[65, 88, 111, 134].map(n => <path key={n} d={`M${n} 16v118M40 ${n - 25}h119`} stroke={ink} strokeWidth="6"/>)}
      <rect x="47" y="25" width="105" height="100" rx="19" fill={ink}/>
      <rect x="47" y="21" width="105" height="100" rx="19" fill={main}/>
      <rect x="59" y="33" width="81" height="76" rx="12" fill="white"/>
      <path d="M99 42Q100 68 128 71Q100 74 99 100Q98 74 70 71Q98 68 99 42" fill={main}/>
      <path d="M119 42l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill={accent}/>
    </g>,
  }
  return <svg viewBox="0 0 200 150" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="99" cy="74" r="66" fill={accent} opacity=".44"/>
    <ellipse cx="99" cy="77" rx="94" ry="39" transform="rotate(-26 99 77)" stroke="white" strokeWidth="2" strokeDasharray="6 6"/>
    {subjects[theme]}
    <path d="m23 17 4 11 11 4-11 4-4 11-4-11-11-4 11-4zm153 76 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={main}/>
    <circle cx="162" cy="16" r="5" fill="white"/>
    <circle cx="31" cy="125" r="4" fill={accent}/>
  </svg>
}

const symbols = { ai: Sparkles, robot: Cpu, arts: Music2, photo: Camera, launch: Rocket, code: Code2 }

function useClub(event) {
  const { db } = useApp()
  return db.clubs.find(club => club.id === event.clubId && club.orgId === event.orgId)
}

export function EventBanner({ event }) {
  const club = useClub(event)
  const theme = clubTheme(club?.name)
  const [background, , , color] = palettes[theme]
  const Symbol = symbols[theme]
  return <div className="cc-event-banner" style={{ background, color }}>
    {event.banner
      ? <img src={event.banner} alt={event.title}/>
      : <><div><Symbol size={22}/><strong>{club?.name || 'Campus event'}</strong></div><Illustration theme={theme}/></>}
  </div>
}

function BookmarkButton({ item }) {
  const { user, toggleSaved } = useApp()
  const saved = !!user.saved?.includes(item.id)
  return <button className="icon-btn" aria-pressed={saved} onClick={() => toggleSaved(item.id)}
    title={saved ? 'Remove from saved items' : 'Save item'} aria-label={'Save ' + item.title}>
    <Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/>
  </button>
}

function eventClosed(event) {
  return isPast(event.registrationDeadline) || isPast(event.date, event.time)
}

export function EventCard({ event }) {
  const { user, open } = useApp()
  const club = useClub(event)
  return <article className="card cc-event-card">
    <button className="cc-event-open" onClick={() => open('event', { id: event.id })}>
      <EventBanner event={event}/>
      <span className="cc-event-copy">
        <span className="cc-wrap">
          <Badge tone={club?.type === 'Technical' ? 'blue' : 'pink'}>{club?.type || 'Campus'}</Badge>
          {user.registered?.includes(event.id)
            ? <Badge tone="green">Registered</Badge>
            : eventClosed(event) ? <Badge tone="gray">Registration closed</Badge> : null}
          {user.calendar?.includes(event.id) && <CalendarCheck size={16} className="cc-added" aria-label="Added to calendar"/>}
        </span>
        <strong>{event.title}</strong>
        <span className="cc-meta"><CalendarDays size={15}/>{formatDate(event.date)} · {formatTime(event.time)}</span>
        <span className="cc-meta"><MapPin size={15}/>{event.venue}</span>
        <span className="cc-more">View details <ArrowRight size={15}/></span>
      </span>
    </button>
    <BookmarkButton item={event}/>
  </article>
}

function EventRegistration({ event }) {
  const { user, open, close, update, toast } = useApp()
  const back = () => open('event', { id: event.id })
  function submit() {
    if (eventClosed(event)) return toast('Registration is closed.', 'error')
    if (update(db => {
      const student = db.users.find(u => u.id === user.id && u.role === 'student')
      student.registered = [...new Set([...(student.registered || []), event.id])]
      student.calendar = [...new Set([...(student.calendar || []), event.id])]
    })) {
      toast('Registration simulated. Event added to your calendar.')
      back()
    }
  }
  return <Modal title="Confirm registration" subtitle={event.title} onClose={close}
    footer={<><button className="btn" onClick={back}>Back</button>
      <button className="btn primary" onClick={submit}><Check size={16}/> Confirm registration</button></>}>
    <div className="cc-stack">
      <div className="cc-date-box"><Ticket size={22}/><div><span>Registering as</span><strong>{user.name} · {user.roll}</strong></div></div>
      <p>{formatDate(event.date)} at {formatTime(event.time)} · {event.venue}</p>
      <p>{event.eligibility} · {event.teamSize} · {event.fee || 'Free'}</p>
      <p className="muted">This is a demo registration. Your RSVP stays in this browser. No information is sent and no fee is collected.</p>
    </div>
  </Modal>
}

function EventDetails({ event }) {
  const { db, user, close, go, open, update, toast } = useApp()
  const club = useClub(event)
  const added = user.calendar?.includes(event.id)
  const registered = user.registered?.includes(event.id)
  const student = user.role === 'student'
  function toggleCalendar() {
    if (update(db => {
      const profile = db.users.find(u => u.id === user.id)
      profile.calendar = added ? profile.calendar.filter(eventId => eventId !== event.id) : [...(profile.calendar || []), event.id]
    })) toast(added ? 'Event removed from My calendar' : 'Event added to My calendar')
  }
  const details = [
    ['Eligibility', event.eligibility], ['Team size', event.teamSize],
    ['Register by', formatDate(event.registrationDeadline)], ['Entry fee', event.fee || 'Free'],
    ['Contact', event.contact], ['Prizes', event.prizes],
  ]
  return <Modal title={event.title} subtitle={club?.name} onClose={close} size="lg"
    footer={<>
      <BookmarkButton item={event}/>
      {student && <button className="btn" onClick={toggleCalendar}>
        {added ? <><CalendarCheck size={16}/>Remove from calendar</> : <><CalendarPlus size={16}/>Add to calendar</>}
      </button>}
      {registered ? <Badge tone="green">Registered</Badge> :
        eventClosed(event) ? <Badge tone="gray">Registration closed</Badge> :
          student && <button className="btn primary" onClick={() => open('event', { id: event.id, register: true })}>
            <Ticket size={16}/>Register
          </button>}
    </>}>
    <div className="cc-stack cc-event-details">
      <EventBanner event={event}/>
      <div className="cc-wrap">
        <span className="cc-meta"><CalendarDays size={16}/>{formatDate(event.date)} · {formatTime(event.time)}</span>
        <span className="cc-meta"><MapPin size={16}/>{event.venue}</span>
      </div>
      {student && added && <div className="cc-wrap">
        <Badge tone="green">On my calendar</Badge>
        <button className="cc-more" onClick={() => go('calendar', { date: event.date, mine: true })}>View day <ArrowRight size={15}/></button>
      </div>}
      {event.authorId === user.id && <p className="muted">
        {db.users.filter(u => u.orgId === user.orgId && u.registered?.includes(event.id)).length} demo registrations
      </p>}
      <p className="cc-description">{event.description}</p>
      <dl className="cc-event-data">{details.map(([label, value]) => value && <div key={label}>
        <dt>{label}</dt><dd>{value}</dd>
      </div>)}</dl>
      <div><h4>Event rules</h4><p className="cc-description">{event.rules}</p></div>
      {event.link && <a className="cc-more" href={event.link} target="_blank" rel="noopener noreferrer">
        Registration link <ExternalLink size={14}/>
      </a>}
    </div>
  </Modal>
}

function PublishEvent({ club }) {
  const { user, close, update, go, toast } = useApp()
  const [date, setDate] = useState(day(7))
  const [until, setUntil] = useState(day(6))
  const [banner, setBanner] = useState('')
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  function onBanner(e) {
    const input = e.currentTarget
    const file = input.files[0]
    setError('')
    setBanner('')
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 400 * 1024) {
      input.value = ''
      return setError('Choose a PNG, JPEG or WebP image up to 400 KB.')
    }
    setReading(true)
    const reader = new FileReader()
    function invalid() {
      input.value = ''
      setReading(false)
      setError('The banner could not be loaded. Please choose another image.')
    }
    reader.onerror = invalid
    reader.onload = () => {
      const image = new Image()
      image.onerror = invalid
      image.onload = () => {
        setBanner(reader.result)
        setReading(false)
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  }
  function publish(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const data = Object.fromEntries([...form].map(([key, value]) => [key, value.trim()]))
    if (['title', 'description', 'eligibility', 'venue', 'contact', 'teamSize', 'rules'].some(field => !data[field]))
      return setError('Please fill all required fields with text.')
    if (isPast(data.date, data.time)) return setError('Choose an upcoming event date and time.')
    if (data.registrationDeadline > data.date || isPast(data.registrationDeadline))
      return setError('Registration must close between today and the day of the event.')
    if (data.link && !/^https?:\/\//i.test(data.link)) return setError('Provide a link starting with https:// or http://.')
    if (reading) return
    const event = {
      ...data, id: id(), createdAt: Date.now(), clubId: club.id, banner,
      authorId: user.id, orgId: user.orgId,
    }
    if (update(db => { db.events.unshift(event) })) {
      toast('Event published to your campus')
      go('events', { published: event.id })
    }
  }
  return <Modal title="Publish event" subtitle={'Organized by ' + club.name} size="lg" onClose={close}
    footer={<><button className="btn" onClick={close}>Cancel</button>
      <button type="submit" form="publish-event" className="btn primary" disabled={reading}><Check size={16}/>Publish event</button></>}>
    <form className="form-grid" id="publish-event" onSubmit={publish}>
      <label className="field span-2">Event name<input name="title" autoFocus required maxLength={100} placeholder="e.g. Campus Code Sprint"/></label>
      <label className="field span-2">Description<textarea name="description" required rows={3} maxLength={3000} placeholder="What should participants expect?"/></label>
      <label className="field span-2">Event banner (optional)
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onBanner} disabled={reading}/>
        <span className="muted">PNG, JPEG or WebP up to 400 KB. Leave blank to use your club illustration.</span>
      </label>
      {banner && <img className="cc-banner-preview span-2" src={banner} alt="Banner preview"/>}
      <label className="field">Event date<input name="date" type="date" min={day()} max="9999-12-31" value={date} required
        onChange={e => { const d = e.target.value; setDate(d); if (d && d < until) setUntil(d) }}/></label>
      <label className="field">Start time<input name="time" type="time" required defaultValue="14:00"/></label>
      <label className="field">Venue<input name="venue" required maxLength={120} placeholder="e.g. Seminar Hall 2"/></label>
      <label className="field">Registration deadline<input name="registrationDeadline" type="date" min={day()} max={date} value={until} onChange={e => setUntil(e.target.value)} required/></label>
      <label className="field">Eligibility<input name="eligibility" required maxLength={140} defaultValue="All students"/></label>
      <label className="field">Team size<input name="teamSize" required maxLength={80} defaultValue="Individual"/></label>
      <label className="field">Contact information<input name="contact" required maxLength={140} defaultValue={user.email}/></label>
      <label className="field">Participation fee (optional)<input name="fee" maxLength={80} placeholder="Free"/></label>
      <label className="field span-2">Registration link (optional)<input name="link" type="url" maxLength={500} placeholder="https://… or leave blank for in-app registration"/></label>
      <label className="field span-2">Event rules<textarea name="rules" required maxLength={1400} rows={2} defaultValue="Carry your college ID and arrive 10 minutes early."/></label>
      <label className="field span-2">Prize details (optional)<input name="prizes" maxLength={250} placeholder="e.g. Books for the top three teams"/></label>
      {error && <p className="error span-2" role="alert">{error}</p>}
    </form>
  </Modal>
}

function ClubCard({ club, onSelect }) {
  const { events } = useApp()
  const count = events.filter(event => event.clubId === club.id).length
  const theme = clubTheme(club.name)
  const [background, , , color] = palettes[theme]
  const Symbol = symbols[theme]
  return <div className="card cc-club">
    <div className="cc-symbol" style={{ background, color }}><Symbol size={25}/></div>
    <h3>{club.name}</h3>
    <p className="muted">{club.description}</p>
    {count ? <button className="cc-more" onClick={onSelect}>View {count} {count === 1 ? 'event' : 'events'} <ArrowRight size={15}/></button>
      : <span className="muted">No events published yet</span>}
  </div>
}

export default function Events() {
  const { user, db, events, open } = useApp()
  const [section, setSection] = useState('Events')
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [clubId, setClubId] = useState('')
  const [sort, setSort] = useState('Recently published')
  const clubs = db.clubs.filter(c => c.orgId === user.orgId)
  const canCreate = user.role === 'coordinator' && clubs.some(c => c.id === user.clubId)
  function reset(next = section) {
    setCategory('All')
    setClubId('')
    setQuery('')
    setSection(next)
  }
  const text = query.trim().toLowerCase()
  const filtered = events.filter(event => {
    const club = clubs.find(c => c.id === event.clubId)
    return (!clubId || event.clubId === clubId) &&
      (category === 'All' || category === club?.type || (category === 'On my calendar' && user.calendar?.includes(event.id))) &&
      [event.title, event.venue, event.description, club?.name].join(' ').toLowerCase().includes(text)
  })
  if (sort === 'Recently published') filtered.sort((a, b) => b.createdAt - a.createdAt)
  const groups = ['Technical', 'Non-technical'].map(type => ({
    type, clubs: clubs.filter(club => club.type === type && [club.name, club.description].join(' ').toLowerCase().includes(text)),
  })).filter(g => g.clubs.length)
  const create = canCreate && <button className="btn primary" onClick={() => open('createEvent')}><Plus size={17}/> Publish event</button>
  return <div className="cc-activities">
    <PageHeader title="Events & Clubs" subtitle="Discover what’s happening across your campus." actions={create}/>
    <div className="cc-filter-bar cc-space">
      <div className="cc-tabs">{['Events', 'Clubs'].map(s => <button key={s} aria-pressed={section === s} onClick={() => reset(s)}>
        {s === 'Events' ? <CalendarDays size={16}/> : <UsersRound size={16}/>}{s}
      </button>)}</div>
      <label className="cc-search"><Search size={17}/><input type="search" placeholder={'Search ' + section.toLowerCase()} aria-label={'Search ' + section.toLowerCase()} value={query} onChange={e => setQuery(e.target.value)}/></label>
    </div>
    {section === 'Events'
      ? <>
        <div className="cc-filter-bar cc-space">
          <div className="cc-chips">
            {['All', 'Technical', 'Non-technical', ...(user.role === 'student' ? ['On my calendar'] : [])].map(type =>
              <button key={type} aria-pressed={category === type} onClick={() => { setCategory(type); setClubId('') }}>{type}</button>)}
          </div>
          <div className="cc-wrap">
            <select aria-label="Filter by club" value={clubId} onChange={e => { setClubId(e.target.value); setCategory('All') }}>
              <option value="">All clubs</option>{clubs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select aria-label="Sort events" value={sort} onChange={e => setSort(e.target.value)}><option>Recently published</option><option>By event date</option></select>
          </div>
        </div>
        {filtered.length
          ? <div className="cc-tiles">{filtered.map(event => <EventCard key={event.id} event={event}/>)}</div>
          : <div className="card"><Empty icon={CalendarDays} title={events.length ? 'No matching events' : 'No campus events yet'}
            description={category === 'On my calendar' ? 'Open an event and select Add to calendar to see it here.' : 'New events will appear here when club coordinators publish them.'}
            action={events.length ? <button className="btn" onClick={() => reset()}>Clear filters</button> : create}/></div>}
      </>
      : groups.length ? groups.map(group => <section key={group.type} className="cc-group">
        <h2>{group.type} clubs</h2>
        <div className="cc-tiles">{group.clubs.map(club => <ClubCard key={club.id} club={club}
          onSelect={() => { reset('Events'); setClubId(club.id) }}/>)}</div>
      </section>) : <div className="card"><Empty icon={UsersRound} title="No clubs found"
        description={clubs.length ? 'Try a different search.' : 'Your organization can add campus clubs here.'}/></div>}
  </div>
}

const platforms = {
  CodeChef: { color: '#905035', background: '#fff2e9', icon: Trophy },
  Codeforces: { color: '#2362bd', background: '#e4efff', icon: Flag },
  LeetCode: { color: '#ae6203', background: '#fff3d6', icon: Code2 },
}

export function ContestRow({ contest }) {
  const { open } = useApp()
  const { color, background, icon: Symbol } = platforms[contest.platform] || platforms.LeetCode
  return <div className="cc-contest-row">
    <button className="cc-contest-open" onClick={() => open('contest', { id: contest.id })}>
      <span className="cc-symbol" style={{ background, color }}><Symbol size={23}/></span>
      <span className="cc-contest-name"><span className="cc-meta">{contest.platform}</span><strong>{contest.title}</strong></span>
      <span className="cc-contest-time">
        <span className="cc-meta"><CalendarDays size={15}/>{formatDate(contest.date)}</span>
        <span className="cc-meta"><Clock3 size={15}/>{formatTime(contest.time)} · {contest.duration}</span>
      </span>
      <ArrowUpRight size={18} className="cc-row-arrow"/>
    </button>
    <BookmarkButton item={contest}/>
  </div>
}

function ContestDetails({ contest }) {
  const { close, go } = useApp()
  return <Modal title={contest.title} subtitle={contest.platform + ' · Fictional demo schedule'} onClose={close}
    footer={<><BookmarkButton item={contest}/><button className="btn primary" onClick={() => go('calendar', { date: contest.date })}>
      <CalendarDays size={16}/> View on calendar</button></>}>
    <div className="cc-stack">
      <div className="cc-date-box"><Trophy size={23}/><div>
        <span>{formatDate(contest.date)}</span><strong>{formatTime(contest.time)} · {contest.duration}</strong>
      </div></div>
      <p className="cc-description">{contest.description}</p>
      <p className="muted">This example uses an invented date and time. Check the platform for its official contest schedule.</p>
      {contest.link && <a className="cc-more" href={contest.link} target="_blank" rel="noopener noreferrer">
        Visit {contest.platform} <ExternalLink size={14}/>
      </a>}
    </div>
  </Modal>
}

export function Contests() {
  const { contests } = useApp()
  const [platform, setPlatform] = useState('All')
  const list = contests.filter(c => platform === 'All' || c.platform === platform)
  return <div className="cc-activities">
    <PageHeader title="Coding Contests" subtitle="Fictional demo schedules for coding practice. All times are local."/>
    <div className="cc-chips cc-space">{['All', ...new Set(contests.map(c => c.platform))].map(name =>
      <button key={name} aria-pressed={platform === name} onClick={() => setPlatform(name)}>{name}</button>)}</div>
    <div className="card">
      {list.length ? list.map(c => <ContestRow contest={c} key={c.id}/>)
        : <Empty icon={Trophy} title="No contests scheduled" description="Your campus coding schedule will appear here."/>}
    </div>
  </div>
}

export function EventModals() {
  const { db, user, events, contests, modal } = useApp()
  if (!user || !modal) return null
  if (modal.type === 'createEvent' && user.role === 'coordinator') {
    const club = db.clubs.find(c => c.id === user.clubId && c.orgId === user.orgId)
    if (club) return <PublishEvent club={club}/>
  }
  if (modal.type === 'event') {
    const event = events.find(e => e.id === modal.id)
    if (!event) return null
    return modal.register && user.role === 'student' ? <EventRegistration event={event}/> : <EventDetails event={event}/>
  }
  if (modal.type === 'contest') {
    const contest = contests.find(c => c.id === modal.id)
    if (contest) return <ContestDetails contest={contest}/>
  }
  return null
}

import {useState} from 'react'
import {ArrowRight, BookOpen, CalendarDays, ChevronLeft, ChevronRight, CircleCheckBig, Clock3, Code2, FileText, GraduationCap, ListChecks, Megaphone, Plus, UsersRound} from 'lucide-react'
import {useApp} from '../context.jsx'
import {Badge,Empty,PageHeader} from '../components/UI.jsx'
import {day,formatDate,formatTime,recipients,taskStatus} from '../services/model.js'
import {calendarItems,shiftDate} from '../services/activities.js'
import {TaskRow} from './Tasks.jsx'
import {EventCard} from './Events.jsx'
import './dashboard.css'

function Panel({title,route,children}) {
  const {go}=useApp()
  return <section className="card dash-panel">
    <header><h2>{title}</h2>{route && <button className="text-link" onClick={()=>go(route)}>View all <ArrowRight size={14}/></button>}</header>
    {children}
  </section>
}

function MiniCalendar({entries}){
  const {go}=useApp()
  const [month,setMonth]=useState(day().slice(0,8)+'01')
  const start = new Date(month+'T12:00').getDay()
  const days = new Date(shiftDate(month,-1,1)+'T12:00').getDate()
  const dates = new Set(entries.map(e=>e.date))
  return <section className="card mini-calendar">
    <header><button onClick={()=>go('calendar',{date:month})}>{formatDate(month,{month:'long',year:'numeric'})}</button>
      <button className="icon-btn" aria-label="Previous month" onClick={()=>setMonth(shiftDate(month,0,-1))}><ChevronLeft size={17}/></button>
      <button className="icon-btn" aria-label="Next month" onClick={()=>setMonth(shiftDate(month,0,1))}><ChevronRight size={17}/></button>
    </header>
    <div>{['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><span key={d}>{d}</span>)}
      {Array.from({length:7*Math.ceil((start+days)/7)},(_,i)=>{
        const date=shiftDate(month,i-start)
        return <button key={date} className={(date===day()?'today ':date.slice(0,7)!==month.slice(0,7)?'outside ':'')+(dates.has(date)?'has-activity':'')} aria-label={formatDate(date)} onClick={()=>go('calendar',{date})}>{Number(date.slice(-2))}</button>
      })}
    </div>
  </section>
}

function Feed({items,type,empty}) {
  const {open,db,user}=useApp()
  if(!items.length) return <p className="dash-empty">{empty}</p>
  return items.map(n=>{
    const kind = type || n.type
    const notice=kind==='notice'
    const Icon = {notice:Megaphone,event:CalendarDays,contest:Code2,task:ListChecks}[kind]
    const owner = db.users.find(u=>u.id===n.authorId)
    const students = notice && n.action && n.authorId===user.id ? recipients(db,n) : []
    const count=students.filter(s=>n.progress?.[s.id]==='Completed').length
    return <button key={n.id} className="feed-item" onClick={()=>open(kind,{id:n.id})}>
      <i className={'tone-'+(n.tone||{notice:'purple',event:'green',contest:'amber',task:'blue'}[kind])}><Icon size={18}/></i>
      <div><strong>{n.title}</strong><span>
        {type==='notice' ? [n.category,owner?.name,formatDate(n.publishDate,{day:'numeric',month:'short'})].filter(Boolean).join(' · ') :
          [n.platform || n.venue || n.category,formatDate(n.date||n.deadline,{day:'numeric',month:'short'}),formatTime(n.time)].filter(Boolean).join(' · ')}
      </span></div>
      {students.length ? <Badge tone="green">{count}/{students.length} completed</Badge> : notice && user.role==='student' && !user.read?.includes(n.id) ? <span className="new-dot" title="Unread"/> : <ChevronRight size={16}/>}
    </button>
  })
}

export function Classes(){
  const {user,db,open}=useApp()
  const classes=db.classes.filter(c=>user.classIds.includes(c.id))
  return <><PageHeader title="My Classes" subtitle="Sections assigned by your administrator." actions={<button className="btn primary" onClick={()=>open('createNotice',{assign:true})}><Plus size={17}/>Assign task</button>}/>
    <div className="class-grid">{classes.length ? classes.map(c=>{
      const students=db.users.filter(u=>u.classId===c.id)
      return <div className="card account-card" key={c.id}>
        <Badge>{c.code}</Badge><h2>{db.departments.find(d=>d.id===c.deptId)?.code} · Year {c.year} · Section {c.section}</h2>
        <p className="muted">{students.length} enrolled students</p>
        {students.map(u=><div key={u.id} className="class-student"><strong>{u.name}</strong><span>{u.roll}</span></div>)}
      </div>
    }):<Empty icon={BookOpen} title="No classes assigned" description="An administrator can assign you to a section in Directory."/>}</div>
  </>
}

export default function Dashboard(){
  const app=useApp()
  const {user,db,tasks,events,announcements,contests,open,go}=app
  const student=user.role==='student'
  const faculty=user.role==='faculty'
  const mine=announcements.filter(n=>n.authorId===user.id)
  const upcoming=events.filter(e=>e.date>=day())
  const club=db.clubs.find(c=>c.id===user.clubId)
  const hosted=events.filter(e=>e.clubId===user.clubId).sort((a,b)=>b.createdAt-a.createdAt)
  const active=tasks.filter(t=>taskStatus(t)!=='Completed')
  const deadlines=active.filter(t=>t.deadline && taskStatus(t)!=='Overdue').sort((a,b)=>(a.deadline+a.time).localeCompare(b.deadline+b.time))
  const entries=calendarItems(app)
  const today=entries.filter(e=>e.date===day())
  const stats=student?[
    [ListChecks,'Pending tasks',active.filter(t=>taskStatus(t)==='Pending').length,'purple','tasks',{status:'Pending'}],[Clock3,'Due in 7 days',deadlines.filter(t=>t.deadline<=day(6)).length,'amber','calendar'],
    [CalendarDays,'Upcoming events',upcoming.length,'blue','events'],[CircleCheckBig,'Completed',tasks.length-active.length,'green','tasks',{status:'Completed'}],
  ]:faculty?[
    [GraduationCap,'Assigned classes',user.classIds.length,'purple','classes'],[UsersRound,'Students',db.users.filter(u=>user.classIds.includes(u.classId)).length,'blue','classes'],
    [Megaphone,'My announcements',mine.length,'amber','announcements'],[ListChecks,'Tasks assigned',mine.filter(n=>n.action).length,'green','announcements'],
  ]:[
    [CalendarDays,'Club events',hosted.length,'purple','events'],[UsersRound,'Registrations',hosted.reduce((sum,e)=>sum+db.users.filter(u=>u.registered?.includes(e.id)).length,0),'green','events'],
    [Megaphone,'My announcements',mine.length,'blue','announcements'],
  ]
  const title=student?'Welcome back, '+user.name.split(' ')[0]+'!':faculty?'Faculty dashboard':club?.name || 'Club dashboard'
  return <>
    <PageHeader title={title} subtitle={formatDate(day(),{weekday:'long',day:'numeric',month:'long',year:'numeric'})} actions={student?
      <button className="btn primary" onClick={()=>open('createTask')}><Plus size={17}/>Add task</button>:<>
      {faculty && <button className="btn" onClick={()=>open('createNotice',{assign:true})}><ListChecks size={17}/>Assign task</button>}
      <button className={faculty?'btn primary':'btn'} onClick={()=>open('createNotice')}><Plus size={17}/>New announcement</button>
      {!faculty && club && <button className="btn primary" onClick={()=>open('createEvent')}><Plus size={17}/>Publish event</button>}</>}/>
    <section className="dash-stats">{stats.map(([Icon,title,count,tone,route,params])=>
      <button className="card" key={title} onClick={()=>go(route,params)}><i className={'tone-'+tone}><Icon size={22}/></i><div><span>{title}</span><strong>{count}</strong></div></button>)}</section>
    <div className="dash-layout">
      <div className="dash-col">
        {!faculty && !student && <Panel title="Published events" route="events"><Feed type="event" items={hosted} empty="Publish your first club event to see it here."/></Panel>}
        {faculty && <div className="faculty-tip"><i><FileText size={25}/></i><div><h3>Turn a notice into a task</h3><p>Try a sample circular, review the extracted details and choose your class.</p></div><button className="btn" onClick={()=>open('createNotice')}>Analyze notice <ArrowRight size={15}/></button></div>}
        <Panel title={student?'Latest announcements':'My announcements'} route="announcements">
          <Feed items={student?announcements.slice(0,3):mine} type="notice" empty="No announcements yet."/>
        </Panel>
        {student && <Panel title="My tasks" route="tasks">
          {active.length?active.slice(0,4).map(t=><TaskRow key={t.id} task={t}/>):<p className="dash-empty">Your task list is clear.</p>}
        </Panel>}
        {(student || faculty) && <Panel title="Upcoming events" route="events">
          {upcoming.length?<div className="dash-events">{upcoming.slice(0,2).map(e=><EventCard event={e} key={e.id}/>)}</div>:<p className="dash-empty">No upcoming events.</p>}
        </Panel>}
      </div>
      <aside className="dash-col">
        <MiniCalendar entries={entries}/>
        <Panel title="Today’s schedule" route="calendar"><Feed items={today} empty="Nothing scheduled today."/></Panel>
        {student && <Panel title="Upcoming deadlines" route="tasks"><Feed type="task" items={deadlines.slice(0,3)} empty="No deadlines coming up."/></Panel>}
        {student && <Panel title="Upcoming contests" route="contests"><p className="fictional">Fictional demo schedule</p><Feed type="contest" items={contests.filter(c=>c.date>=day()).slice(0,3)} empty="No upcoming contests."/></Panel>}
      </aside>
    </div>
  </>
}

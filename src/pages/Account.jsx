import { useState } from 'react'
import { ArrowRight, Bookmark, Bell, CalendarDays, CheckCheck, ChevronRight, ClipboardList, LogIn, Megaphone, RotateCcw, Trophy } from 'lucide-react'
import {useApp} from '../context.jsx'
import {Avatar,Badge,Empty,PageHeader} from '../components/UI.jsx'
import {userInfo} from '../components/Shell.jsx'
import {formatDate,roleLabels} from '../services/model.js'

export function Login(){
  const {db,open,switchUser,go}=useApp()
  const [error,setError]=useState('')
  function submit(e) {
    e.preventDefault()
    const email=e.target.email.value.trim().toLowerCase()
    const match=db.users.find(u=>u.email.toLowerCase()===email)
    const request=db.requests.find(r=>r.email===email)
    if(match) switchUser(match.id)
    else setError(request?'Your application is '+request.status+'.':'Account not found. Select a demo account or register first.')
  }
  return <main className="card login-card">
    <span className="tone-purple"><LogIn size={24}/></span>
    <h1>Welcome back</h1>
    <p className="muted">Enter an approved email to try the demo. No password or real sign-in is required.</p>
    <form onSubmit={submit}>
      <label className="field">Institutional email<input type="email" required name="email" placeholder="charan@vnrvjiet.in" onChange={()=>setError('')}/></label>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="btn primary">Log in <ArrowRight size={17}/></button>
    </form>
    <button className="btn" onClick={()=>open('roles')}>Explore Demo</button>
    <button className="text-link" onClick={()=>go('register-student')}>Student Registration</button>
  </main>
}

export function Profile(){
  const {db,user,org,open}=useApp()
  const dept = db.departments.find(d=>d.id===user.deptId)
  const fields=[['Institution',org?.name],['Organization ID',org?.code],['Institutional email',user.email],[user.roll?'Roll number':'Account ID',user.roll||user.code],['Department',dept?.name],['Membership',userInfo(db,user)]]
  return <><PageHeader title="Profile" subtitle="Your current demo identity." actions={<button className="btn" onClick={()=>open('roles')}>Switch role</button>}/>
    <div className="card account-card">
      <div className="account-name"><Avatar user={user} size={64}/><div><h2>{user.name}</h2><Badge>{roleLabels[user.role]}</Badge></div></div>
      <dl className="form-grid">{fields.filter(f=>f[1]).map(([k,v])=><div key={k}><dt className="muted">{k}</dt><dd>{v}</dd></div>)}</dl>
    </div></>
}
export function Settings(){
  const {reset,editUser,user,toast}=useApp()
  return <><PageHeader title="Settings" subtitle="Preferences for this browser."/>
    <div className="card account-card">
      {user.role!=='platform' && <label className="account-option"><input type="checkbox" checked={user.reminders!==false} onChange={e=>{if(editUser(u=>{u.reminders=e.target.checked}))toast('Reminder preferences saved')}}/><span><strong>Deadline and event reminders</strong><small>Include upcoming activities in your notifications.</small></span></label>}
      <h3>Demo data</h3>
      <p className="muted">All profiles share this browser’s demo database. Resetting removes new entries and restores the sample accounts, activities and dates for every institution.</p>
      <button className="btn danger" onClick={reset}><RotateCcw size={16}/>Reset Demo Data</button>
    </div></>
}
const icons={notice:Megaphone,event:CalendarDays,contest:Trophy,task:ClipboardList}
export function Notifications(){
  const {user,notifications,editUser,open,toast}=useApp()
  const [unread,onlyUnread]=useState(false)
  const list=notifications.filter(n=>!unread || !n.seen)
  function read(ids) {
    return editUser(u=>{u.seen=[...new Set([...(u.seen||[]),...ids])]})
  }
  return <><PageHeader title="Notifications" subtitle="Updates and reminders for your account." actions={<button className="btn" disabled={!notifications.some(n=>!n.seen)} onClick={()=>{if(read(notifications.map(n=>n.id)))toast('All notifications marked as read')}}><CheckCheck size={17}/>Mark all as read</button>}/>
    <label className="unread-filter"><input type="checkbox" checked={unread} onChange={e=>onlyUnread(e.target.checked)}/>Unread only</label>
    <section className="card">{list.length?list.map(n=>{
      const Icon=icons[n.type]
      return <div className="inbox-row" key={n.id}>
        <button className="feed-item" onClick={()=>{read([n.id]);open(n.type,{id:n.ref})}}>
          <i className={n.seen?'tone-gray':'tone-purple'}><Icon size={19}/></i>
          <div><strong>{n.title}</strong><span>{n.label}</span></div>
          {!n.seen && <Badge>New</Badge>}
        </button>
        {!n.seen && <button className="icon-btn" title="Mark as read" aria-label={'Mark as read '+n.title} onClick={()=>read([n.id])}><CheckCheck size={17}/></button>}
      </div>
    }):<Empty icon={Bell} title="You’re all caught up" description={'No '+(unread?'unread ':'')+'notifications for '+user.name+'.'}/>}</section></>
}
export function Saved(){
  const {user,announcements,events,contests,open,toggleSaved,go}=useApp()
  const items=[...announcements.map(n=>({...n,type:'notice'})),...events.map(e=>({...e,type:'event'})),...contests.map(c=>({...c,type:'contest'}))]
  const list=(user.saved||[]).map(id=>items.find(i=>i.id===id)).filter(Boolean)
  return <><PageHeader title="Saved Items" subtitle="Your bookmarks, ready when you need them."/>
    <div className="card">{list.length?list.map(item=>{
      const Icon=icons[item.type]
      return <div className="inbox-row" key={item.id}><button className="feed-item" onClick={()=>open(item.type,{id:item.id})}>
        <i className="tone-purple"><Icon size={19}/></i><div><strong>{item.title}</strong><span>{item.category || item.platform || 'Event'} · {formatDate(item.date||item.publishDate)}</span></div><ChevronRight size={16}/>
      </button><button className="icon-btn" title="Remove bookmark" aria-label={'Remove '+item.title} onClick={()=>toggleSaved(item.id)}><Bookmark size={18} fill="currentColor"/></button></div>
    }):<Empty icon={Bookmark} title="No bookmarks yet" description="Save an announcement or event to find it here." action={<button className="btn" onClick={()=>go('announcements')}>Browse announcements</button>}/>}</div>
  </>
}

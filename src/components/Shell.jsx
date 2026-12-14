import { useState, useEffect } from 'react'
import { ArrowLeftRight, Bell, Bookmark, Building2, CalendarDays, ChevronRight, CircleUserRound, ClipboardList, GraduationCap, LayoutDashboard, LogOut, Megaphone, Menu, PanelLeftClose, PanelLeftOpen, School, Settings, ShieldCheck, Trophy, UsersRound, X, BookOpenCheck, University, Sparkles, ChevronDown } from 'lucide-react'
import { useApp } from '../context.jsx'
import { roleLabels } from '../services/model.js'
import { Avatar, Logo, Modal } from './UI.jsx'
import './shell.css'

const items = {
  dashboard:['Dashboard',LayoutDashboard],announcements:['Announcements',Megaphone],tasks:['My Tasks',ClipboardList],
  calendar:['Smart Calendar',CalendarDays],events:['Events & Clubs',UsersRound],contests:['Contests',Trophy],
  saved:['Saved Items',Bookmark],notifications:['Notifications',Bell],profile:['Profile',CircleUserRound],settings:['Settings',Settings],
  admin:['Directory',Building2],classes:['My Classes',School],
}
export function routesFor(role) {
  if (role==='platform') return ['dashboard','admin','profile','settings']
  const extra = {org:['admin'],dept:['admin'],faculty:['classes'],student:['tasks'],coordinator:[]}
  return ['dashboard',...(['dept','org','faculty'].includes(role)?extra[role]:[]),'announcements',...(role==='student'?extra.student:[]),'calendar','events','contests','saved','notifications','profile','settings']
}
const roleIcons = {student:GraduationCap,faculty:BookOpenCheck,coordinator:UsersRound,org:University,dept:Building2,platform:ShieldCheck}
const roleTone = {student:'purple',faculty:'blue',coordinator:'pink',org:'green',dept:'amber',platform:'gray'}
export function userInfo(db,u) {
  const dept = db.departments.find(d=>d.id===u.deptId)
  const group = db.classes.find(c=>c.id===u.classId)
  const club = db.clubs.find(c=>c.id===u.clubId)
  return [dept?.code,group && 'Year '+group.year,group && 'Section '+group.section,club?.name].filter(Boolean).join(' · ')
}

export function Roles() {
  const {user,db,switchUser,close,reset,page}=useApp()
  const [orgId,setOrg]=useState(user?.orgId || db.orgs[0].id)
  const [all,setAll]=useState(false)
  const [query,setQuery]=useState('')
  const quick = ['charan','faculty','coord','dept','org','platform','cse','other'].map(id=>db.users.find(u=>u.id===id)).filter(Boolean)
  const list = all ? db.users.filter(u=>(u.orgId===orgId || u.role==='platform') && [u.name,u.email,userInfo(db,u),roleLabels[u.role],u.roll].join(' ').toLowerCase().includes(query.trim().toLowerCase())) : quick
  return <Modal size="lg" title={page==='home'?'Explore the demo':'Switch demo role'} onClose={close}
    subtitle="Choose a profile. Changes stay in this browser as you switch roles."
    footer={<div className="roles-foot"><span>Unofficial student project · Demo accounts</span><button onClick={reset}>Reset Demo Data</button></div>}>
    <div className="roles-tabs"><button aria-pressed={!all} onClick={()=>setAll(false)}>Quick access</button><button aria-pressed={all} onClick={()=>setAll(true)}>All accounts</button></div>
    {all && <div className="roles-filter"><select aria-label="Institution" value={orgId} onChange={e=>setOrg(e.target.value)}>{db.orgs.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select><input type="search" placeholder="Find name, role or email" aria-label="Search accounts" value={query} onChange={e=>setQuery(e.target.value)}/></div>}
    <div className="roles-grid">
      {list.map(u=>{
        const Icon=roleIcons[u.role]
        const org=db.orgs.find(o=>o.id===u.orgId)
        return <button className="role-tile" key={u.id} onClick={()=>switchUser(u.id)}>
          <i className={'tone-'+roleTone[u.role]}><Icon size={21}/></i>
          <div><strong>{roleLabels[u.role]}{u.id===user?.id?' · Current':''}</strong>
          <span>{u.name}</span>
          <small>{org && org.id!=='north' ? org.name : userInfo(db,u) || org?.name || 'All institutions'}</small></div>
          <ChevronRight size={16}/>
        </button>
      })}
    </div>
    {!list.length && <p className="muted py-5">No profiles found. Try a different institution or search.</p>}
  </Modal>
}

export default function Shell({children,active}) {
  const {user,db,org,open,go,notifications,logout}=useApp()
  const [collapsed,collapse]=useState(()=>localStorage.getItem('cc-mini')==='yes')
  const [drawer,setDrawer]=useState(false)
  const unread=notifications.filter(n=>!n.seen).length
  const routes=routesFor(user.role)
  const platform=user.role==='platform'
  function visit(route){setDrawer(false);go(route)}
  useEffect(()=>{
    const key=e=>{if(e.key==='Escape')setDrawer(false)}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  function toggle(){collapse(!collapsed);localStorage.setItem('cc-mini',collapsed?'no':'yes')}
  return <div className={'workspace'+(collapsed?' compact':'')+(drawer?' drawer-open':'')}>
    {drawer && <button aria-label="Dismiss menu" className="drawer-mask" onClick={()=>setDrawer(false)}/>}
    <aside className="rail">
      <div className="rail-brand"><Logo onClick={()=>visit('home')}/><button className="icon-btn mobile-btn" aria-label="Close menu" onClick={()=>setDrawer(false)}><X size={18}/></button></div>
      <nav aria-label="Workspace">{routes.map(route=>{
        const [name,Icon]=items[route]
        const title=platform && route==='admin'?'Organizations':name
        return <button key={route} title={title} aria-label={title} aria-current={active===route?'page':undefined} className={route==='profile'?'rail-separate':''} onClick={()=>visit(route)}>
          <Icon size={19}/><span>{title}</span>{route==='notifications' && !!unread && <small>{unread}</small>}
        </button>
      })}</nav>
      <div className="rail-bottom">
        <button className="demo-info" onClick={()=>{setDrawer(false);open('roles')}} title="Switch demo role"><Sparkles size={18}/><span>Demo workspace<small>Unofficial student project</small></span></button>
        <button className="logout" onClick={logout} title="Log out" aria-label="Log out"><LogOut size={18}/><span>Log out</span></button>
      </div>
    </aside>
    <div className="work-body">
      <header className="topbar">
        <button className="icon-btn mobile-btn" aria-label="Open menu" onClick={()=>setDrawer(true)}><Menu size={21}/></button>
        <button className="icon-btn collapse-btn" onClick={toggle} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'}>{collapsed?<PanelLeftOpen size={20}/>:<PanelLeftClose size={20}/>}</button>
        <div className="top-org"><Building2 size={18}/><span>{org?.name||'Platform console'}</span></div>
        <button className="btn switch-btn" onClick={()=>open('roles')}><ArrowLeftRight size={16}/><span>Switch role</span><ChevronDown size={15}/></button>
        {!platform && <button className="icon-btn bell-btn" aria-label={'Notifications, '+unread+' unread'} onClick={()=>visit('notifications')}><Bell size={20}/>{!!unread && <small>{unread>99?'99+':unread}</small>}</button>}
        <button className="top-user" aria-label="My profile" onClick={()=>visit('profile')}><Avatar user={user} size={38}/><div><strong>{user.name}</strong><span>{user.role==='student' ? userInfo(db,user) : roleLabels[user.role]}</span></div></button>
      </header>
      <main className="page-body">{children}</main>
    </div>
  </div>
}

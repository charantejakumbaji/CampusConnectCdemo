import { useEffect, useState } from 'react'
import { ArrowRight, Building2, CalendarDays, ChevronDown, CircleCheckBig, GraduationCap, ListChecks, Megaphone, Menu, Sparkles, UsersRound, X, WandSparkles, Check, ChevronRight } from 'lucide-react'
import { useApp } from '../context.jsx'
import { Logo } from '../components/UI.jsx'
import { day,formatDate } from '../services/model.js'
import './landing.css'

const links = [['overview','Overview'],['features','Features'],['how','How it works']]
export function PublicHeader() {
  const {go,page,open}=useApp()
  const [menu,setMenu]=useState('')
  const [active,setActive]=useState('overview')
  useEffect(()=>{
    function dismiss(e) {
      if(e.key==='Escape' || (e.type==='click' && !e.target.closest('.site-nav'))) setMenu('')
    }
    function track(){
      const visible = links.filter(([id])=>document.getElementById(id)?.getBoundingClientRect().top <= 140)
      const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight-5
      setActive(end ? 'how' : visible.at(-1)?.[0] || 'overview')
    }
    document.addEventListener('click',dismiss)
    document.addEventListener('keydown',dismiss)
    window.addEventListener('scroll',track)
    return ()=>{document.removeEventListener('click',dismiss);document.removeEventListener('keydown',dismiss);window.removeEventListener('scroll',track)}
  },[])
  function jump(id) {
    setMenu('')
    if(page!=='home') go('home')
    requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'}))
  }
  const visit = route=>{setMenu('');go(route)}
  const nav = links.map(([id,name])=><button key={id} className={page==='home' && active===id?'active':''} onClick={()=>jump(id)}>{name}</button>)
  const choices = <><button onClick={()=>visit('register-student')}><GraduationCap size={18}/>Student Registration</button>
    <button onClick={()=>visit('register-org')}><Building2 size={18}/>Register Your Organization</button></>
  return <header className="site-nav"><div className="landing-width nav-wrap">
    <Logo onClick={()=>visit('home')}/>
    <nav className="desktop-nav">{nav}</nav>
    <div className="nav-ctas">
      <button className="nav-login" onClick={()=>visit('login')}>Log in</button>
      <button className="btn primary register-trigger" aria-expanded={menu==='register'} onClick={()=>setMenu(menu==='register'?'':'register')}>Register <ChevronDown size={16}/></button>
      <button className="icon-btn menu-trigger" aria-label="Navigation menu" aria-expanded={menu==='mobile'} onClick={()=>setMenu(menu==='mobile'?'':'mobile')}>{menu==='mobile'?<X/>:<Menu/>}</button>
      {menu && <div className="nav-menu card">
        {menu==='mobile' && <>{nav}<button onClick={()=>{setMenu('');open('roles')}}>Explore Demo</button></>}
        {choices}
      </div>}
    </div>
  </div></header>
}

const features = [
  [Megaphone,'Announcements','Get the updates meant for your department, year and section.','purple','announcements'],
  [ListChecks,'Task Management','Track assignments and personal to-dos with priorities and deadlines.','blue','tasks'],
  [CalendarDays,'Smart Calendar','See exams, tasks and events in one personal schedule.','green','calendar'],
  [UsersRound,'Events & Clubs','Discover workshops, coding contests and student communities.','amber','events'],
]
function CampusArt() {
  return <div className="campus-art" aria-hidden="true">
    <div className="art-halo"/>
    <img className="hero-campus" src="./campus.png" fetchPriority="high" alt=""/>
    <svg className="art-flight" viewBox="0 0 195 96" fill="none">
      <path d="M3 92C25 52 89 80 102 48C122 2 65 36 90 53C112 67 147 38 161 22" stroke="#aea8fa" strokeWidth="1.8" strokeDasharray="5 6" strokeLinecap="round"/>
      <g transform="translate(147 1) rotate(-9 20 20)"><path d="m0 10 44-8-24 34-3-15Z" fill="#9185fb"/><path d="M17 21 44 2 13 18l-4 12Z" fill="#5446db"/><path d="M9 30 17 21l1 4Z" fill="#4032b5"/></g>
    </svg>
    <div className="float-card float-notice"><i className="tone-purple"><Megaphone/></i><div><strong>New announcement</strong><span>Exam schedule released</span></div></div>
    <div className="float-card float-task"><i className="tone-green"><CircleCheckBig/></i><div><strong>Task completed</strong><span>Project abstract</span></div></div>
    <div className="float-card float-event"><i className="tone-amber"><CalendarDays/></i><div><strong>Tech Fest</strong><span>{formatDate(day(3),{day:'numeric',month:'short'})} · 10:00 AM</span></div></div>
  </div>
}

export default function Landing() {
  const {go,open,switchUser,db}=useApp()
  function tryRole(id,role,route='dashboard'){
    const profile=db.users.find(u=>u.id===id)||db.users.find(u=>u.role===role && u.orgId==='north')
    if(profile) switchUser(profile.id,route)
    else open('roles')
  }
  return <main className="landing">
    <section id="overview"><div className="landing-width hero">
      <div className="hero-copy">
        <div className="hero-tag"><Sparkles size={16} strokeWidth={2.1}/>AI-powered campus platform</div>
        <h1>Your campus,<br/><span>connected.</span></h1>
        <p>Keep up with announcements, tasks, events and deadlines in one smart workspace for your campus.</p>
        <div className="hero-actions">
          <button className="btn primary" onClick={()=>open('roles')}>Explore Demo <ArrowRight size={19}/></button>
          <button className="btn" onClick={()=>go('register-org')}><Building2 size={18}/>Register Your Organization</button>
        </div>
        <div className="student-link">Are you a student? <button onClick={()=>go('register-student')}>Student Registration <ChevronRight size={16}/></button></div>
      </div>
      <CampusArt/>
    </div></section>
    <section id="features">
      <div className="landing-width">
        <h2>Everything in one place</h2>
        <div className="feature-grid">{features.map(([Icon,name,description,tone,route])=>
          <button className="card feature-card" key={name} onClick={()=>tryRole('charan','student',route)} title={'Explore '+name+' as a demo student'}>
            <i className={'tone-'+tone}><Icon size={24}/></i>
            <h3>{name}</h3><p>{description}</p>
            <span>Try demo <ArrowRight size={14}/></span>
          </button>)}</div>
      </div>
    </section>
    <section id="how" className="landing-width steps">
      <div><span className="eyebrow">How it works</span>
      <h2>From circular to checklist</h2>
      <p>Follow one assignment from the faculty desk to a student’s calendar.</p>
      <button className="btn primary" onClick={()=>tryRole('faculty','faculty')}>Try the faculty demo <ArrowRight size={17}/></button>
      </div>
      <ol>{[[WandSparkles,'Analyze a notice','Paste a circular or try a sample. Local demo rules suggest the action, audience and due date.'],[Megaphone,'Review and publish','Confirm the details and choose a class. Its students receive the notice, task and calendar deadline.'],[Check,'Follow progress','Switch to a student to complete the task, then return to faculty to see the updated count.']].map(([Icon,title,body])=>
        <li key={title}><i className="tone-purple"><Icon size={20}/></i><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol>
    </section>
    <footer className="site-footer"><div className="landing-width"><Logo onClick={()=>go('home')}/><p>Unofficial student project demo · Fictional data and simulated AI</p><button onClick={()=>open('roles')}>Explore Demo <ArrowRight size={16}/></button></div></footer>
  </main>
}

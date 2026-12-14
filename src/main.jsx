import { createRoot } from 'react-dom/client'
import './styles.css'
import {AppProvider,useApp} from './context.jsx'
import Shell,{routesFor,Roles} from './components/Shell.jsx'
import Landing,{PublicHeader} from './pages/Landing.jsx'
import Register from './pages/Register.jsx'
import {Login,Profile,Settings,Notifications,Saved} from './pages/Account.jsx'
import Admin from './pages/Admin.jsx'
import Announcements,{NoticeModals} from './pages/Announcements.jsx'
import Calendar from './pages/Calendar.jsx'
import Events,{Contests,EventModals} from './pages/Events.jsx'
import Tasks,{TaskModals} from './pages/Tasks.jsx'
import Dashboard,{Classes} from './pages/Dashboard.jsx'

function App(){
  const {page,user,modal,params}=useApp()
  const publicView=['home','login','register-org','register-student'].includes(page) || !user
  const active=!publicView && routesFor(user.role).includes(page)?page:'dashboard'
  const pages={admin:Admin,classes:Classes,announcements:Announcements,calendar:Calendar,events:Events,contests:Contests,tasks:Tasks,profile:Profile,settings:Settings,notifications:Notifications,saved:Saved}
  const Page=pages[active] || (['platform','org','dept'].includes(user?.role)?Admin:Dashboard)
  return <>
    {publicView ? <><PublicHeader/>{page==='home'?<Landing/>:page.startsWith('register-')?<Register key={page} type={page.slice(9)}/>:<Login/>}</> :
      <Shell active={active} key={user.id}>
        <Page key={active+JSON.stringify(params)}/><NoticeModals/><TaskModals/><EventModals/>
      </Shell>}
    {modal?.type==='roles' && <Roles/>}
  </>
}

createRoot(document.getElementById('root')).render(<AppProvider><App/></AppProvider>)

import { createContext, useContext, useEffect, useState, useRef } from 'react'
import { forUser, notificationsFor } from './services/model.js'
import { loadData, saveData, sessionKey, subscribe } from './services/storage.js'
import { seed } from './data/seed.js'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'
import { Modal } from './components/UI.jsx'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)
const readRoute = () => {
  const [page,query] = location.hash.replace(/^#\/?/,'').split('?')
  return {page:page||'home',params:Object.fromEntries(new URLSearchParams(query))}
}
export function AppProvider({children}) {
  const [db,setDb] = useState(loadData)
  const latest = useRef(db)
  const [who,setWho] = useState(()=>sessionStorage.getItem(sessionKey))
  const [route,setRoute] = useState(readRoute)
  const [modal,setModal] = useState(null)
  const [dialog,setDialog] = useState(null)
  const [message,setMessage] = useState(null)
  const [,setClock] = useState(0)
  const user = db.users.find(u=>u.id===who)
  const data = forUser(db,user)
  const notifications = notificationsFor(data,user)
  const close = ()=>setModal(null)
  function open(type,options={}) {
    setMessage(null)
    setModal({type,...options})
  }
  const toast = (text,type='success')=>setMessage({text,type})
  const confirm = (text)=>new Promise(resolve=>setDialog({text,resolve}))
  const answer = (accepted)=>{dialog.resolve(accepted);setDialog(null)}
  function go(page,params={}) {
    const query = new URLSearchParams(params).toString()
    const target = '#/'+page+(query?'?'+query:'')
    if (target !== location.hash) history.pushState(null,'',target)
    setRoute({page,params})
    close()
    window.scrollTo(0,0)
  }
  useEffect(()=>{
    const pop = ()=>{setRoute(readRoute());close();window.scrollTo(0,0)}
    window.addEventListener('popstate',pop)
    const tick = setInterval(()=>setClock(Date.now()),30000)
    const unsubscribe = subscribe(data=>{latest.current=data;setDb(data)})
    return ()=>{clearInterval(tick);unsubscribe();window.removeEventListener('popstate',pop)}
  },[])
  useEffect(()=>{
    if(!message) return
    const timer = setTimeout(()=>setMessage(null),3500)
    return ()=>clearTimeout(timer)
  },[message])

  // Persist the whole change before notifying the UI. Failed uploads or validation
  // never leave a partial change in the active session.
  function update(recipe) {
    try {
      const draft = structuredClone(latest.current)
      recipe(draft)
      saveData(draft)
      latest.current = draft
      setDb(draft)
      return true
    } catch (error) {
      toast(error.name==='QuotaExceededError'?'Browser storage is full. Try a smaller attachment or reset demo data.':error.message,'error')
      return false
    }
  }
  function switchUser(id,page='dashboard') {
    const next = latest.current.users.find(u=>u.id===id)
    if(!next) return toast('This account is unavailable. Choose another profile.','error')
    sessionStorage.setItem(sessionKey,id)
    setWho(id)
    go(page)
  }
  function logout() {
    sessionStorage.removeItem(sessionKey)
    setWho(null)
    go('home')
  }
  async function reset() {
    if(!await confirm('Reset demo data for every role and institution? This removes your changes and restores fresh sample dates.')) return
    if(update(draft=>Object.assign(draft,seed()))) {
      logout()
      toast('Demo data restored')
    }
  }
  function editUser(fn) {
    return update(draft=>fn(draft.users.find(u=>u.id===who)))
  }
  function toggleSaved(id) {
    const saved = user.saved?.includes(id)
    if(editUser(u=>{u.saved=saved?u.saved.filter(x=>x!==id):[id,...(u.saved||[])]})) toast(saved?'Removed from saved items':'Saved for later')
  }
  function markRead(id) {
    if(!user.read?.includes(id)) editUser(u=>{u.read=[...(u.read||[]),id]})
  }
  return <AppContext.Provider value={{db,user,update,editUser,go,open,close,toast,confirm,modal,...route,switchUser,...data,toggleSaved,markRead,notifications,logout,reset}}>
    {children}
    {dialog && <Modal size="sm" title="Confirm action" onClose={()=>answer(false)} footer={<><button className="btn" onClick={()=>answer(false)}>Cancel</button><button className="btn primary" onClick={()=>answer(true)}>Confirm</button></>}>
      <p>{dialog.text}</p>
    </Modal>}
    {message && <div role="status" className={'toast '+message.type}>{message.type==='error'?<AlertCircle size={20}/>:<CheckCircle2 size={20}/>}<span>{message.text}</span><button aria-label="Dismiss" onClick={()=>setMessage(null)}><X size={16}/></button></div>}
  </AppContext.Provider>
}

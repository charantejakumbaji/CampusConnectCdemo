import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X, Inbox } from 'lucide-react'

export function Logo({onClick}) {
  return <button type="button" className="brand" onClick={onClick} aria-label="CampusConnect AI home">
    <img src="./brand.svg" alt="" width="42" height="42"/>
    <span>CampusConnect <b>AI</b></span>
  </button>
}

export function Modal({title,subtitle,onClose,size='md',children,footer}) {
  const titleId = useId()
  const panel = useRef(null)
  const callback = useRef(onClose)
  callback.current = onClose
  useEffect(()=>{
    const prior = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow='hidden'
    const box=panel.current
    box.focus()
    const onKey = e=>{
      const active = document.querySelectorAll('.modal-panel')
      if (active[active.length-1]!==box) return
      if(e.key==='Escape') {e.preventDefault();callback.current?.()}
      if(e.key!=='Tab') return
      const targets = [...box.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea, select, a[href], [tabindex="0"]')].filter(el=>el.offsetWidth)
      if (!targets.length) return
      const first=targets[0],last=targets[targets.length-1]
      if(e.shiftKey && (document.activeElement===first || document.activeElement===box)) {e.preventDefault();last.focus()}
      if(!e.shiftKey && document.activeElement===last) {e.preventDefault();first.focus()}
    }
    document.addEventListener('keydown',onKey)
    return ()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',onKey);prior?.focus?.({preventScroll:true})}
  },[])
  return createPortal(<div className="modal-wrap" onMouseDown={e=>{if(e.target===e.currentTarget) onClose?.()}}>
    <section ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={'modal-panel size-'+size}>
      <header className="modal-head"><div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-btn" type="button" aria-label="Close dialog" onClick={onClose}><X size={20}/></button></header>
      <div className="modal-body">{children}</div>
      {footer && <footer className="modal-foot">{footer}</footer>}
    </section>
  </div>,document.body)
}

export function PageHeader({title,subtitle,actions}) {
  return <div className="page-heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="page-actions">{actions}</div>}</div>
}
export function Empty({icon:Icon=Inbox,title,description,action}) {
  return <div className="empty-state"><span><Icon size={24}/></span><h3>{title}</h3>{description && <p>{description}</p>}{action}</div>
}
export function Avatar({user,size=36}) {
  const parts = (user?.name || 'Guest').replace(/^(Dr|Prof)\.\s*/,'').trim().split(/\s+/)
  return <span className={'avatar avatar-'+(user?.role||'')} aria-hidden="true" style={{width:size,height:size,fontSize:size*0.36}}>
    {(parts[0][0]+(parts.length>1?parts.at(-1)[0]:'')).toUpperCase()}
  </span>
}
export function Badge({tone='purple',children}) {
  return <span className={'badge tone-'+tone}>{children}</span>
}

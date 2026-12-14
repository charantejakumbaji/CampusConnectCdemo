import { useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, FileCheck2, GraduationCap, Landmark, MailCheck,
} from 'lucide-react'
import { useApp } from '../context.jsx'
import { Modal } from '../components/UI.jsx'
import { registration, submitRequest } from '../services/admin.js'
import './admin.css'

function DocumentInput() {
  const [sample, setSample] = useState(false)
  return <div className="adm-proof">
    <label htmlFor="org-proof">Verification document</label>
    {sample
      ? <div className="adm-sample-proof"><FileCheck2 size={18}/>Sample authorization.pdf
          <input type="hidden" name="document" value="Sample authorization.pdf"/>
        </div>
      : <input id="org-proof" type="file" accept="application/pdf,image/jpeg,image/png" name="document" required/>}
    <div>
      <small>Demo only. Only the file name is saved.</small>
      <button type="button" className="adm-link" onClick={() => setSample(!sample)}>
        {sample ? 'Use your file' : 'Use sample PDF'}
      </button>
    </div>
  </div>
}

function InstitutionFields() {
  return <>
    <label>Organization name
      <input name="name" required maxLength={100} placeholder="College or university name"/>
    </label>
    <label>Organization type
      <select name="type" defaultValue="" required>
        <option value="" disabled>Select type</option>
        {['Engineering college', 'University', 'College', 'School', 'Institute', 'Other'].map(value => <option key={value}>{value}</option>)}
      </select>
    </label>
    <label>Official website
      <input name="website" inputMode="url" maxLength={250} required placeholder="https://college.edu"/>
    </label>
    <label>Email domain
      <input name="domain" required maxLength={150} placeholder="college.edu" autoCapitalize="none"/>
    </label>
    <label>Authorized representative name
      <input name="representative" maxLength={80} required placeholder="Full name"/>
    </label>
    <label>Contact number
      <input type="tel" name="phone" maxLength={20} required placeholder="+91 98765 43210"/>
    </label>
    <label>Official email
      <input type="email" name="email" maxLength={150} required placeholder="admin@college.edu"/>
    </label>
    <label>Address
      <input name="address" required maxLength={250} placeholder="Street, city, state and PIN code"/>
    </label>
    <DocumentInput/>
  </>
}

// Public registration and directory edits both resolve a displayed class
// code to a single internal classId. Changing any parent resets its children.
export function StudentFields({admin, student}) {
  const {db, params} = useApp()
  const [orgId, setOrgId] = useState(admin?.orgId || db.orgs.find(org => org.code === params?.org)?.id || '')
  const [deptId, setDeptId] = useState(student?.deptId || (admin?.role === 'dept' ? admin.deptId : ''))
  const [year, setYear] = useState(String(db.classes.find(row => row.id === student?.classId)?.year || ''))
  const org = db.orgs.find(row => row.id === orgId)
  const classes = db.classes.filter(row => row.orgId === orgId && row.deptId === deptId)
  const years = [...new Set(classes.map(row => row.year))].sort()
  const departments = db.departments.filter(row => row.orgId === orgId)
  return <>
    <label>Full name
      <input name="name" required maxLength={80} defaultValue={student?.name} placeholder="As in your college records"/>
    </label>
    <label>Roll number
      <input name="roll" required minLength={3} maxLength={32} defaultValue={student?.roll} placeholder="e.g. 24071A1234"/>
    </label>
    {!admin && <label>Organization ID
      <select name="orgId" required value={orgId} onChange={e => {
        setOrgId(e.target.value)
        setDeptId('')
        setYear('')
      }}>
        <option value="" disabled>Select institution</option>
        {db.orgs.map(o => <option value={o.id} key={o.id}>{o.code} · {o.name}</option>)}
      </select>
    </label>}
    {admin?.role !== 'dept' && <label>Department ID
      <select name="deptId" required disabled={!orgId} value={deptId} onChange={e => {
        setDeptId(e.target.value)
        setYear('')
      }}>
        <option value="" disabled>{org && !departments.length ? 'No departments yet' : 'Select department'}</option>
        {departments.map(d => <option key={d.id} value={d.id}>{org.code}-{d.code} · {d.name}</option>)}
      </select>
    </label>}
    <label>Academic year
      <select value={year} onChange={e => setYear(e.target.value)} disabled={!deptId} required>
        <option value="" disabled>{deptId && !years.length ? 'No classes yet' : 'Select year'}</option>
        {years.map(value => <option value={value} key={value}>Year {value}</option>)}
      </select>
    </label>
    <label>Section
      <select name="classId" required disabled={!year} defaultValue={student?.classId || ''} key={deptId + year}>
        <option value="" disabled>Select section</option>
        {classes.filter(c => c.year === Number(year)).map(c => <option key={c.id} value={c.id}>Section {c.section}</option>)}
      </select>
    </label>
    <label>Institutional email
      <input name="email" type="email" maxLength={150} required defaultValue={student?.email} placeholder={`name@${org?.domain || 'college.edu'}`}/>
    </label>
    {!admin && <label>Demo password
      <input type="password" required minLength={8} maxLength={80} autoComplete="new-password" placeholder="8+ characters, never saved"
        onChange={e => e.target.setCustomValidity(e.target.value.trim().length < 8 ? 'Use at least eight non-space characters.' : '')}/>
    </label>}
    {org && (!departments.length || (deptId && !years.length)) &&
      <p className="span-2 error">An administrator needs to create classes for this department first.</p>}
  </>
}

function VerifyEmail({email, onVerified, onClose}) {
  const [code, setCode] = useState(() => String(Math.floor(Math.random() * 900000) + 100000))
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  return <Modal title="Verify your email" onClose={onClose} size="sm">
    <form className="adm-verify" onSubmit={e => {
      e.preventDefault()
      if (input !== code) return setError('The code doesn’t match. Enter the six digits shown above.')
      onVerified()
    }}>
      <p>Confirm your address <strong>{email}</strong> to send this request for approval.</p>
      <div className="adm-demo-code">
        <MailCheck size={24}/>
        <span>Simulated inbox <strong>{code}</strong></span>
        <button type="button" className="adm-link" onClick={() => {
          setCode(String(Math.floor(Math.random() * 900000) + 100000))
          setError('')
          setInput('')
        }}>New code</button>
      </div>
      <label className="field">Verification code
        <input required autoFocus autoComplete="one-time-code" value={input} inputMode="numeric" maxLength={6}
          placeholder="Enter the code above" onChange={e => setInput(e.target.value.replace(/\D/g, ''))}/>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" type="submit">Verify &amp; submit request <ArrowRight size={16}/></button>
    </form>
  </Modal>
}

export default function Register({type}) {
  const {db, update, go, switchUser} = useApp()
  const [draft, setDraft] = useState(null)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const student = type === 'student'
  const Icon = student ? GraduationCap : Landmark
  const reviewer = student ? 'organization' : 'platform'
  const approver = db.users.find(user => student ? user.role === 'org' && user.orgId === draft?.orgId : user.role === 'platform')

  function prepare(e) {
    e.preventDefault()
    setError('')
    try {
      setDraft(registration(db, type, Object.fromEntries(new FormData(e.currentTarget))))
    } catch (err) {
      setError(err.message)
    }
  }
  if (submitted) return <section className="adm-registered card">
    <span className="adm-emblem"><CheckCircle2 size={32}/></span>
    <h1>Request submitted</h1>
    <p>We verified <strong>{draft.email}</strong> in the demo. Your {reviewer} administrator can now approve your {student ? 'membership' : 'institution'}. After approval, sign in with this email.</p>
    {approver && <button className="btn primary" onClick={() => switchUser(approver.id)}>Review as {reviewer} admin <ArrowRight size={16}/></button>}
    <button className="btn ghost" onClick={() => go('home')}>Back to home</button>
  </section>

  return <main className="adm-register">
    <button className="adm-back" onClick={() => go('home')}><ArrowLeft size={16}/> Back to home</button>
    <div className="card adm-registration">
      <aside>
        <span className="adm-emblem"><Icon size={28}/></span>
        <h1>{student ? 'Student registration' : 'Register your organization'}</h1>
        <p>{student ? 'Join your class to see campus notices, events and personal deadlines.' : 'Set up a private workspace for your departments, faculty and students.'}</p>
        <ol>
          {[student ? 'Student details' : 'Organization details', 'Email verification', 'Admin approval'].map((step, i) =>
            <li key={step} className={i === (draft ? 1 : 0) ? 'current' : ''}>
              <span>{draft && i === 0 ? <Check size={16}/> : i + 1}</span>{step}
            </li>)}
        </ol>
        <small>Unofficial project demo. Use fictional details. No emails are sent.</small>
      </aside>
      <form onSubmit={prepare} onChange={() => error && setError('')}>
        <h2>{student ? 'Student details' : 'Organization details'}</h2>
        <div className="form-grid adm-registration-fields">
          {student ? <StudentFields/> : <InstitutionFields/>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          <button type="button" className="adm-link" onClick={() => go('login')}>Already registered? Log in</button>
          <button className="btn primary">Verify email <ArrowRight size={16}/></button>
        </footer>
      </form>
    </div>
    {draft && <VerifyEmail email={draft.email} onClose={() => setDraft(null)} onVerified={() => {
      if (update(db => submitRequest(db, type, draft))) setSubmitted(true)
      else setDraft(null)
    }}/>}
  </main>
}

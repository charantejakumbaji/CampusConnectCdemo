import {useState} from 'react'
import {
  ArrowRight, BookOpen, Building2, Check, ChevronRight, Copy, GraduationCap, Inbox, Landmark, Mail,
  Pencil, Plus, Search, ShieldCheck, Trash2, UserRound, UsersRound, X,
} from 'lucide-react'
import {useApp} from '../context.jsx'
import {Avatar, Badge, Empty, Modal, PageHeader} from '../components/UI.jsx'
import {decideRequest, mayReview, removeRecord, saveRecord} from '../services/admin.js'
import {formatDate} from '../services/model.js'
import {StudentFields} from './Register.jsx'
import './admin.css'

const directory = {
  org:        {label: 'Organizations', noun: 'organization', Icon: Landmark},
  department: {label: 'Departments', noun: 'department', Icon: Building2},
  section:    {label: 'Classes & sections', noun: 'class', Icon: BookOpen},
  faculty:    {label: 'Faculty', noun: 'faculty member', Icon: UserRound},
  student:    {label: 'Students', noun: 'student', Icon: GraduationCap},
  club:       {label: 'Clubs', noun: 'club', Icon: UsersRound},
  dept:       {label: 'Dept. admins', noun: 'department admin', Icon: ShieldCheck},
}

const ofId = (rows, id) => rows.find(row => row.id === id)
const statusColors = {pending:'amber', approved:'green', rejected:'red'}
const adminTitles = {platform: 'Platform overview', org: 'Campus overview', dept: 'Department overview'}
const sectionTitle = c => c ? `Year ${c.year} · Section ${c.section}` : ''

function visibleRecords(db, user) {
  if (user.role === 'platform') return {org:db.orgs}
  const local = row => row.orgId === user.orgId
  const visible = row => local(row) && (user.role === 'org' || row.deptId === user.deptId)
  const members = role => db.users.filter(row => row.role === role && visible(row))
  const common = {section:db.classes.filter(visible), faculty:members('faculty'), student:members('student')}
  if (user.role === 'dept') return common
  return {department: db.departments.filter(local), ...common, club:db.clubs.filter(local), dept:members('dept')}
}

function DetailList({fields}) {
  return <dl className="adm-details">
    {Object.entries(fields).filter(([, value]) => value).map(([key, value]) =>
      <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
  </dl>
}

function InstitutionDetails({row}) {
  return <DetailList fields={{
    Organization:row.name, 'Organization ID':row.code, Type:row.type, Representative:row.representative,
    Website:row.website, Email:row.email, Domain:row.domain, Phone:row.phone, Address:row.address || row.city,
    'Document (demo)':row.document,
  }}/>
}

function RequestReview({request, onClose}) {
  const {db, user, update, toast} = useApp()
  const [choice, setChoice] = useState(null)
  const isOrg = request.kind === 'org'
  const pending = request.status === 'pending'
  const action = choice === 'approve' ? 'Approve' : 'Reject'

  function decide() {
    let code = ''
    const done = update(draft => {
      decideRequest(draft, user, request.id, choice === 'approve')
      code = ofId(draft.requests, request.id).code
    })
    if (done) {
      toast(choice === 'approve' ? (isOrg ? `Organization approved · ${code}` : 'Student membership approved') : 'Request rejected')
      onClose()
    }
  }

  return <Modal title={isOrg ? 'Organization request' : 'Membership request'} onClose={onClose}
    subtitle={`Submitted ${formatDate(request.createdAt)} · ${request.status}`}
    footer={choice ?
      <>
        <button className="btn" onClick={() => setChoice(null)}>Go back</button>
        <button className={'btn ' + (choice === 'approve' ? 'primary' : 'danger')} onClick={decide}>Confirm {choice === 'approve' ? 'approval' : 'rejection'}</button>
      </> : pending ?
      <>
        <button className="btn" onClick={() => setChoice('reject')}><X size={16}/>Reject</button>
        <button className="btn primary" onClick={() => setChoice('approve')}><Check size={16}/>Approve</button>
      </> : <button className="btn" onClick={onClose}>Close</button>}>
    {isOrg ? <InstitutionDetails row={request}/> :
      <DetailList fields={{Student: request.name, 'Roll number':request.roll, Email:request.email,
        Department: ofId(db.departments, request.deptId)?.name, Class:sectionTitle(ofId(db.classes, request.classId))}}/>}
    {choice && <div className="adm-note" role="status">
      <strong>{action} this request?</strong>{' '}
      {choice === 'approve' ? (isOrg ? 'This creates an organization ID and an administrator account for the representative.' : 'This grants access to the selected class and its announcements.') : 'The applicant will need to submit a new request.'}
    </div>}
  </Modal>
}

function Requests({requests}) {
  const {db, user} = useApp()
  const [history, setHistory] = useState(false)
  const [selected, select] = useState(null)
  const request = ofId(requests, selected)
  const platform = user.role === 'platform'
  const filtered = requests.filter(row => (row.status !== 'pending') === history)
  return <section className="card adm-panel">
    <header>
      <h2>{platform ? 'Organization requests' : 'Membership requests'}</h2>
      <div className="adm-toggle">
        <button aria-pressed={!history} onClick={() => setHistory(false)}>Pending</button>
        <button aria-pressed={history} onClick={() => setHistory(true)}>Reviewed</button>
      </div>
    </header>
    {filtered.length === 0 && <Empty icon={Inbox} title={history ? 'No reviewed requests' : 'All caught up'}
      description={history ? 'Approved and rejected requests will appear here.' : `New ${platform ? 'organizations' : 'students'} will appear here after email verification.`}/>}
    {filtered.map(row => <button className="adm-row adm-request" key={row.id} onClick={() => select(row.id)}>
      <div className="adm-id">
        {platform ? <span className="adm-item-icon"><Landmark size={19}/></span> : <Avatar user={row} size={40}/>}
        <span><strong>{row.name}</strong><small>{platform ? row.email : row.roll}</small></span>
      </div>
      <span className="adm-summary">{platform ? row.type : `${ofId(db.departments,row.deptId)?.code} · ${sectionTitle(ofId(db.classes, row.classId))}`}
        <small>{formatDate(row.createdAt)}</small>
      </span>
      <Badge tone={statusColors[row.status]}>{row.status[0].toUpperCase() + row.status.slice(1)}</Badge>
      <span className="adm-link">{history ? 'Details' : 'Review'}<ChevronRight size={15}/></span>
    </button>)}
    {request && <RequestReview request={request} onClose={() => select(null)}/>}
  </section>
}

function RegistrationLink() {
  const {org, toast} = useApp()
  const url = location.href.split('#')[0] + '#/register-student?org=' + encodeURIComponent(org.code)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      toast('Student registration link copied')
    } catch {
      toast('Select the link to copy it manually.', 'error')
    }
  }
  return <section className="card adm-invitation">
    <h2>Invite students</h2>
    <p className="muted">Add this link to your website to preselect {org.name} during registration.</p>
    <div>
      <input aria-label="Student registration link" readOnly onFocus={e => e.target.select()} value={url}/>
      <button className="btn" onClick={copy}><Copy size={16}/>Copy link</button>
    </div>
  </section>
}

function Overview({records}) {
  const {user, org, db, go, open} = useApp()
  const platform = user.role === 'platform'
  const requests = db.requests.filter(r => mayReview(user,r))
  const pending = requests.filter(r => r.status === 'pending')
  const department = ofId(db.departments, user.deptId)
  const metrics = platform ?
    [[Landmark, 'Organizations', db.orgs.length], [Mail, 'Pending requests', pending.length],
      [ShieldCheck,'Approved requests',requests.filter(r => r.status === 'approved').length]] :
    Object.keys(records).slice(0,4).map(key => [directory[key].Icon, directory[key].label, records[key].length, key])
  const caption = platform ? 'Review new institutions and monitor access to the platform.' :
    (department ? department.name + ' · ' + org.name : org.name + ' · ' + org.code)
  return <div className="adm-admin">
    <PageHeader title={adminTitles[user.role]} subtitle={caption} actions={<>
      <button className={platform ? 'btn primary' : 'btn'} onClick={() => go('admin')}>
        {platform ? 'View organizations' : 'Manage directory'}<ArrowRight size={16}/></button>
      {!platform && <button className="btn primary" onClick={() => open('createNotice')}><Plus size={17}/>New announcement</button>}
    </>}/>
    <div className="adm-metrics">
      {metrics.map(([Icon,label,value,key]) => {
        const body = <>
          <span className="adm-item-icon"><Icon size={20}/></span>
          <span><strong>{value}</strong>{label}</span>
          {key && <ChevronRight className="adm-metric-arrow" size={16}/>}
        </>
        return key ?
          <button className="card adm-metric" key={key} onClick={() => go('admin', {tab:key})}>{body}</button> :
          <div className="card adm-metric" key={label}>{body}</div>
      })}
    </div>
    <Requests requests={requests}/>
    {user.role === 'org' && <RegistrationLink/>}
    {platform && <OrganizationList orgs={records.org}/>}
  </div>
}

function OrganizationList({orgs}) {
  const [active, select] = useState(null)
  return <section className="card adm-panel">
    <header><h2>Active organizations</h2><Badge tone="green">{orgs.length} active</Badge></header>
    {orgs.map(row => <button key={row.id} className="adm-row adm-org" onClick={() => select(row)}>
      <div className="adm-id">
        <span className="adm-item-icon"><Landmark size={19}/></span>
        <span><strong>{row.name}</strong><small>{row.domain}</small></span>
      </div>
      <Badge tone="purple">{row.code}</Badge>
      <ChevronRight size={16}/>
    </button>)}
    {active && <Modal title="Organization details" onClose={() => select(null)}><InstitutionDetails row={active}/></Modal>}
    {!orgs.length && <Empty icon={Landmark} title="No organizations found" description="Try another name or public ID."/>}
  </section>
}

function DirectoryForm({kind, row, records, onClose}) {
  const {user, db, org, update, toast} = useApp()
  const [selected, setSelected] = useState(row?.deptId || user.deptId || records.department?.[0]?.id || '')
  const faculty = kind === 'faculty'
  const staff = faculty || kind === 'dept'
  const coordinator = row && kind === 'club' && db.users.find(u => u.role === 'coordinator' && u.clubId === row.id)
  const title = (row ? 'Edit ' : 'Add ') + directory[kind].noun
  const classes = records.section.filter(c => c.deptId === selected)
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values = {...Object.fromEntries(data), classIds:data.getAll('classIds')}
    if (row && kind === 'section') values.deptId = row.deptId
    if (update(draft => saveRecord(draft, user, kind, values, row?.id))) {
      toast(row ? 'Directory updated' : 'Added to directory')
      onClose()
    }
  }
  return <Modal title={title} onClose={onClose} size={kind === 'student' ? 'lg' : 'md'}
    footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" form="directory-form" type="submit">{row ? 'Save changes' : title}</button>
    </>}>
    <form id="directory-form" className="form-grid adm-admin-form" onSubmit={submit}>
      {kind === 'student' ? <StudentFields admin={user} student={row}/> : <>
        {kind !== 'section' && <label className="span-2">{staff ? 'Full name' : kind === 'club' ? 'Club name' : 'Department name'}
          <input name="name" required maxLength={90} defaultValue={row?.name}/>
        </label>}
        {kind === 'department' && <label className="span-2">Department code
          <input name="code" maxLength={12} required placeholder="e.g. CSE" defaultValue={row?.code} readOnly={Boolean(row)}/>
          <small className="muted">Used in public IDs such as {org.code}-CSE.</small>
        </label>}
        {(staff || kind === 'section') && user.role === 'org' && <label className="span-2">Department
          <select name="deptId" required value={selected} disabled={kind === 'section' && Boolean(row)} onChange={e => setSelected(e.target.value)}>
            {records.department.map(d => <option value={d.id} key={d.id}>{d.code} · {d.name}</option>)}
          </select>
        </label>}
        {kind === 'section' && <>
          <label>Academic year
            <select name="year" defaultValue={row?.year || 1}>
              {[1,2,3,4,5,6].map(n => <option key={n} value={n}>Year {n}</option>)}
            </select>
          </label>
          <label>Section<input name="section" maxLength={8} required defaultValue={row?.section} placeholder="e.g. A"/></label>
        </>}
        {staff && <label className="span-2">Email address
          <input name="email" type="email" maxLength={150} required defaultValue={row?.email} placeholder={'name@' + org.domain}/>
        </label>}
        {faculty && <fieldset className="span-2 adm-assignment" key={selected}>
          <legend>Assigned classes</legend>
          {!classes.length && <p className="muted">Create classes in this department to assign them here.</p>}
          {classes.map(c => <label key={c.id}>
            <input type="checkbox" name="classIds" value={c.id} defaultChecked={row?.classIds?.includes(c.id)}/>{sectionTitle(c)}
          </label>)}
        </fieldset>}
        {kind === 'club' && <>
          <label className="span-2">Club type
            <select name="type" defaultValue={row?.type}><option>Technical</option><option>Non-technical</option></select>
          </label>
          <label className="span-2">Description
            <textarea required name="description" rows={3} maxLength={600} defaultValue={row?.description}/>
          </label>
          <label>Coordinator name<input name="coordinator" required={Boolean(coordinator)} maxLength={90} defaultValue={coordinator?.name}/></label>
          <label>Coordinator email<input name="email" type="email" required={Boolean(coordinator)} maxLength={150} defaultValue={coordinator?.email}/></label>
          {!coordinator && <small className="span-2 muted">Complete both coordinator fields to create a demo account with event publishing access.</small>}
        </>}
      </>}
    </form>
  </Modal>
}

function rowLabels(kind, row, db, org) {
  const dept = ofId(db.departments, row.deptId)?.code
  const linked = (key, id, role) => db.users.filter(u => u[key] === id && u.role === role).length
  switch (kind) {
    case 'org': return [row.name,row.code,row.domain]
    case 'department': return [row.name, org.code + '-' + row.code, `${db.classes.filter(c => c.deptId === row.id).length} classes · ${linked('deptId',row.id,'student')} students`]
    case 'section': return [dept + ' · ' + sectionTitle(row), row.code, linked('classId',row.id,'student') + ' students']
    case 'club': return [row.name, row.code + ' · ' + row.type, db.users.find(u => u.clubId === row.id)?.name || 'No coordinator']
    case 'student': return [row.name,row.roll + ' · ' + row.email,dept + ' · ' + sectionTitle(ofId(db.classes, row.classId))]
    case 'faculty': return [row.name, row.code + ' · ' + row.email, dept + ' · ' + (row.classIds?.map(cid => {
      const c = ofId(db.classes, cid)
      return c ? 'Y' + c.year + '-' + c.section : ''
    }).join(', ') || 'No classes assigned')]
    default: return [row.name,row.code + ' · ' + row.email,dept]
  }
}

function Directory({records}) {
  const {org, user, db, params, go, confirm, update, toast} = useApp()
  const platform = user.role === 'platform'
  const tabs = Object.keys(records)
  const kind = tabs.includes(params?.tab) ? params.tab : tabs[0]
  const {label, noun, Icon} = directory[kind]
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState(null)
  const noDept = user.role === 'org' && records.department.length === 0 && !['department','club'].includes(kind)
  const noClass = kind === 'student' && records.section.length === 0
  const rows = records[kind].map(row => ({row, labels:rowLabels(kind,row,db,org)}))
    .filter(item => item.labels.join(' ').toLowerCase().includes(query.trim().toLowerCase()))

  async function remove(row, name) {
    const context = kind === 'student' ? ' This also removes private tasks and progress.' : kind === 'club' ? ' This also removes its coordinator account.' : ''
    if (!await confirm(`Remove “${name}” from the directory?${context}`)) return
    if (update(draft => removeRecord(draft, user, kind, row.id))) toast('Record removed')
  }

  return <div className="adm-admin">
    <PageHeader title={platform ? 'Organizations' : 'Directory'}
      subtitle={platform ? 'View approved institutions and their assigned organization IDs.' : (user.role === 'dept' ? ofId(db.departments,user.deptId)?.name : org.name + ' · ' + org.code)}
      actions={<button className="btn" onClick={() => go('dashboard')}><Inbox size={16}/>View requests</button>}/>
    {!platform && <div className="adm-tabs">
      {tabs.map(key => {
        const {Icon,label} = directory[key]
        return <button key={key} aria-pressed={key === kind} onClick={() => {
          setQuery('')
          go('admin',{tab:key})
        }}><Icon size={16}/>{label}</button>
      })}
    </div>}
    <div className="adm-tools">
      <label className="adm-search">
        <Search size={17}/>
        <input type="search" aria-label={'Search ' + label} value={query} placeholder={'Search ' + label.toLowerCase()} onChange={e => setQuery(e.target.value)}/>
      </label>
      {!platform && !noDept && !noClass && <button className="btn primary" onClick={() => setEditor({})}><Plus size={17}/>Add {noun}</button>}
    </div>
    {platform ? <OrganizationList orgs={rows.map(item => item.row)}/> :
      <section className="card adm-panel">
        <header><h2>{label}</h2><Badge tone="purple">{rows.length} records</Badge></header>
        {rows.map(({row, labels:[name,info,detail]}) =>
          <div className="adm-row" key={row.id}>
            <div className="adm-id">
              {row.role ? <Avatar user={row} size={39}/> : <span className="adm-item-icon"><Icon size={19}/></span>}
              <span><strong>{name}</strong><small>{info}</small></span>
            </div>
            <span className="adm-summary">{detail}</span>
            <div className="adm-buttons">
              <button className="btn sm" aria-label={'Edit ' + name} onClick={() => setEditor({row})}>
                <Pencil size={14}/>{kind === 'faculty' ? 'Edit & assign' : 'Edit'}
              </button>
              <button className="icon-btn adm-remove" aria-label={'Remove ' + name} title="Remove" onClick={() => remove(row,name)}><Trash2 size={16}/></button>
            </div>
          </div>)}
        {!rows.length && <Empty icon={Icon} title={query ? 'No matches found' : 'No records yet'} description={query ? 'Try a different name or ID.' :
          noDept ? 'Add a department to get started.' : noClass ? 'Create a class and section before adding students.' : `Use “Add ${noun}” to create the first record.`}
          action={(noDept || noClass) && <button className="btn" onClick={() => go('admin',{tab: noDept ? 'department' : 'section'})}>{noDept ? 'Open departments' : 'Open classes'}</button>}/>}
      </section>}
    {editor && <DirectoryForm records={records} kind={kind} row={editor.row} onClose={() => setEditor(null)}/>}
  </div>
}

export default function Admin() {
  const {db, user, page} = useApp()
  if (!adminTitles[user?.role]) return <Empty icon={ShieldCheck} title="Administrator access required"/>
  const records = visibleRecords(db,user)
  return page === 'admin' ? <Directory records={records} key={user.id}/> : <Overview records={records} key={user.id}/>
}

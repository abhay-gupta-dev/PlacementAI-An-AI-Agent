import { useEffect, useState } from 'react'
import { ArrowUpRight, Bookmark, Search } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, Loading, PageHeading } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const statuses = ['saved', 'applied', 'interviewing', 'rejected', 'offer', 'archived']

export default function JobsPage() {
  const { user } = useAuth()
  const [form, setForm] = useState({ q: user?.target_role || 'software engineer', location: '', remote: false, internship: false, experience: '' })
  const [query, setQuery] = useState(form)
  const [data, setData] = useState({ results: [], page: 1, total: 0 })
  const [saved, setSaved] = useState([])
  const [tab, setTab] = useState('search')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function change(key, value) { setForm(current => ({ ...current, [key]: value })) }
  async function search(params, page = 1) {
    setBusy(true); setError('')
    try {
      const response = await api.get('/jobs/search', { params: { ...params, page }, timeout: 60000 })
      setData(response.data); setQuery(params)
    } catch (err) { setError(err.response?.data?.detail || 'Job sources could not be reached.') }
    finally { setBusy(false) }
  }
  async function loadSaved() {
    try { setSaved((await api.get('/jobs/saved')).data) }
    catch { setError('Could not load saved jobs.') }
  }
  useEffect(() => { search(form); loadSaved() }, [])
  async function save(job) {
    try {
      await api.post('/jobs/saved', { source: job.source, external_id: job.id, title: job.title, company: job.company, location: job.location, job_url: job.url })
      setData(current => ({ ...current, results: current.results.map(row => row.url === job.url ? { ...row, saved: true } : row) }))
      await loadSaved()
    } catch (err) { setError(err.response?.data?.detail || 'Could not save the role.') }
  }
  async function updateStatus(id, status) {
    try { await api.patch('/jobs/saved/' + id, { status }); await loadSaved() }
    catch { setError('Could not update the application.') }
  }
  return <div className="animate-in">
    <PageHeading eyebrow="OPPORTUNITY TRACKER" title="Find your next role" description="Search public job feeds and track your applications."/>
    <ErrorNotice error={error}/>
    <div className="mb-5 flex gap-3 border-b border-line">
      {['search', 'saved'].map(value => <button key={value} className={'tab-button ' + (tab === value ? 'tab-active' : '')} onClick={() => setTab(value)}>{value === 'search' ? 'Search roles' : 'My applications (' + saved.length + ')'}</button>)}
    </div>
    {tab === 'search' ? <>
      <form className="card mb-5 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3" onSubmit={e => { e.preventDefault(); search(form) }}>
        <label className="field-label">Role or skills<input className="field-input mt-1" required minLength={2} value={form.q} onChange={e => change('q', e.target.value)} placeholder="Python developer"/></label>
        <label className="field-label">Location<input className="field-input mt-1" value={form.location} onChange={e => change('location', e.target.value)} placeholder="City or country"/></label>
        <label className="field-label">Experience<select className="field-input mt-1" value={form.experience} onChange={e => change('experience', e.target.value)}>
          <option value="">Any level</option><option value="entry">Entry level</option><option value="mid">Mid level</option><option value="senior">Senior</option>
        </select></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.remote} onChange={e => change('remote', e.target.checked)}/> Remote only</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.internship} onChange={e => change('internship', e.target.checked)}/> Internships only</label>
        <button className="primary-button" disabled={busy}><Search size={15}/> Search jobs</button>
      </form>
      {(data.notes || []).map(note => <p key={note} className="notice mb-3">{note}</p>)}
      <p className="mb-4 text-xs text-zinc-500">Sources · {Object.entries(data.attribution || {}).map(([name, url]) => <a className="mr-3 underline" href={url} key={name} target="_blank" rel="noreferrer">{name}</a>)} Remote eligibility varies by listing.</p>
      {busy ? <Loading label="Searching job sources…"/> : !data.results.length ? <div className="empty-card">No matches. Try a broader role or clear filters.</div> :
        <div className="grid gap-3">{data.results.map(job => <article className="card p-5" key={job.source + job.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><span className="rounded-full border border-line px-2 py-1 text-xs">{job.provider}</span>
              <h2 className="mt-2 text-lg font-semibold">{job.title}</h2><p className="text-sm text-zinc-500">{job.company} · {job.location}</p></div>
            <div className="flex gap-2"><button disabled={job.saved} className="secondary-button" onClick={() => save(job)}><Bookmark size={14}/>{job.saved ? 'Saved' : 'Save'}</button>
              <a className="primary-button" href={job.url} target="_blank" rel="noreferrer">Apply <ArrowUpRight size={14}/></a></div>
          </div>
          <p className="mt-3 line-clamp-3 text-sm text-zinc-500">{job.description}</p>
          <p className="mt-2 text-xs text-zinc-500">{[job.employment_type, job.experience_level, job.published_date?.slice(0, 10)].filter(Boolean).join(' · ')}</p>
        </article>)}</div>}
      <div className="mt-4 flex items-center justify-between gap-2">
        <button className="secondary-button" disabled={busy || data.page <= 1} onClick={() => search(query, data.page - 1)}>Previous</button>
        <span className="text-xs">Page {data.page} · {data.total} matches</span>
        <button className="secondary-button" disabled={busy || !data.has_more} onClick={() => search(query, data.page + 1)}>Next</button>
      </div>
    </> : <div className="grid gap-3">{saved.length === 0 && <div className="empty-card">No saved roles yet.</div>}
      {saved.map(job => <article key={job.id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div><h2 className="font-semibold">{job.title}</h2><p className="text-sm text-zinc-500">{job.company} · {job.location} · {job.source}</p>
          <a className="text-xs underline" href={job.job_url} target="_blank" rel="noreferrer">Open listing</a></div>
        <select aria-label="Application status" className="field-input w-36" value={job.status} onChange={e => updateStatus(job.id, e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select>
      </article>)}</div>}
  </div>
}

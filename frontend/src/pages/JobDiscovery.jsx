import { useEffect, useState } from 'react'
import { ArrowUpRight, BriefcaseBusiness, Search, Sparkles } from 'lucide-react'
import DiscoveryHeader from '../components/DiscoveryHeader.jsx'
import api from '../services/api.js'

const sourceLinks = {
  'Remote OK': 'https://remoteok.com/',
  Remotive: 'https://remotive.com/',
  Jobicy: 'https://jobicy.com/',
  Arbeitnow: 'https://www.arbeitnow.com/',
}
const topics = [
  ['python', 'Review Python collections, functions and problem-solving examples.'],
  ['react', 'Practise React components, state and effects.'],
  ['javascript', 'Review JavaScript functions, promises and array methods.'],
  ['sql', 'Practise SQL joins, grouping and aggregate queries.'],
  ['java', 'Review Java collections, classes and interfaces.'],
  ['data', 'Practise explaining how you clean and analyse a dataset.'],
  ['design', 'Prepare a portfolio example and explain your design decisions.'],
]

function boardSearches(role, location) {
  const query = encodeURIComponent(role.trim() || 'software engineer')
  const place = encodeURIComponent(location.trim())
  const slug = (role.trim() || 'software engineer').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'software-engineer'
  return [
    ['LinkedIn', `https://www.linkedin.com/jobs/search/?keywords=${query}&location=${place}`],
    ['Indeed', `https://www.indeed.com/jobs?q=${query}&l=${place}`],
    ['Naukri', `https://www.naukri.com/${slug}-jobs?l=${place}`],
    ['Google Jobs', `https://www.google.com/search?q=${encodeURIComponent(`${role || 'software engineer'} jobs ${location}`)}`],
  ]
}

function prepFor(job) {
  const text = (job.title + ' ' + job.description).toLowerCase()
  const matches = topics.filter(([term]) => text.includes(term)).slice(0, 3).map(([, advice]) => advice)
  return [...matches, 'Prepare a short introduction and one project story relevant to this role.']
}

export default function JobDiscovery() {
  const [role, setRole] = useState('software engineer')
  const [location, setLocation] = useState('')
  const [early, setEarly] = useState(false)
  const [results, setResults] = useState([])
  const [notes, setNotes] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)

  async function search(event) {
    event?.preventDefault()
    setBusy(true)
    setError('')
    setExpanded(null)
    try {
      const { data } = await api.get('/discovery/jobs', {
        params: { q: role, location, early_career: early }, timeout: 20000,
      })
      setResults(data.results || [])
      setNotes(data.notes || [])
    } catch {
      setResults([])
      setError('Could not reach the job discovery service. Make sure the backend is running, then try again.')
    } finally { setBusy(false) }
  }
  useEffect(() => { search() }, [])

  return <div className="guest-workspace"><div className="guest-container">
    <DiscoveryHeader />
    <section className="dashboard-orbit"><div><p className="auth-kicker"><span /> PLACEMENTAI JOB SCOUT</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Discover opportunities</h1>
      <p className="mt-3 text-sm text-zinc-400">Search live job-board feeds and plan your preparation for each role.</p>
    </div></section>
    <form onSubmit={search} className="card mb-5 grid gap-3 p-5 md:grid-cols-[1fr_1fr_auto]">
      <label className="field-label">Role or skill<input className="field-input mt-1" value={role} onChange={e => setRole(e.target.value)} placeholder="Software engineer" maxLength={100} /></label>
      <label className="field-label">Location (optional)<input className="field-input mt-1" value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Remote or Berlin" maxLength={100} /></label>
      <button className="primary-button self-end" disabled={busy}><Search size={15} />{busy ? 'Searching…' : 'Search jobs'}</button>
      <label className="flex items-center gap-2 text-xs text-zinc-400"><input type="checkbox" checked={early} onChange={e => setEarly(e.target.checked)} className="accent-lime-400" /> Early-career titles only</label>
    </form>
    {error && <p role="alert" className="notice notice-error mb-4">{error}</p>}
    {notes.map(note => <p key={note} className="notice mb-3">{note}</p>)}
    <section className="card mb-5 p-4">
      <h2 className="text-sm font-semibold">Search other job websites</h2>
      <p className="mt-1 text-xs text-zinc-500">Open a search using the role and location above.</p>
      <div className="mt-3 flex flex-wrap gap-2">{boardSearches(role, location).map(([name, url]) =>
        <a key={name} className="secondary-button" href={url} target="_blank" rel="noreferrer">{name} <ArrowUpRight size={14} /></a>)}</div>
    </section>
    <p className="mb-4 text-xs text-zinc-500">Sources · {Object.entries(sourceLinks).map(([name, url]) =>
      <a key={name} href={url} target="_blank" rel="noreferrer" className="mr-3 text-violet-300">{name} ↗</a>)}</p>
    {!busy && !error && !results.length && <div className="empty-card">No matching listings found. Try a broader role or clear the location filter.</div>}
    <div className="grid gap-3">{results.map(job => <article className="card p-5" key={job.url}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="flex items-center gap-2 text-xs text-violet-300"><BriefcaseBusiness size={14} />{job.source}</p>
          <h2 className="mt-2 text-lg font-semibold">{job.title}</h2>
          <p className="mt-1 text-xs text-zinc-400">{job.company} · {job.location}</p>
        </div>
        <a className="primary-button" href={job.url} target="_blank" rel="noreferrer">View listing <ArrowUpRight size={14} /></a>
      </div>
      <p className="mt-3 text-xs leading-6 text-zinc-400">{job.description.slice(0, 300)}{job.description.length > 300 ? '…' : ''}</p>
      <button className="secondary-button mt-3" onClick={() => setExpanded(expanded === job.url ? null : job.url)}><Sparkles size={14} /> {expanded === job.url ? 'Hide preparation' : 'Preparation suggestions'}</button>
      {expanded === job.url && <ul className="mt-3 list-disc space-y-2 pl-5 text-xs text-zinc-300">{prepFor(job).map(tip => <li key={tip}>{tip}</li>)}</ul>}
    </article>)}</div>
    <p className="mt-5 text-xs text-zinc-500">Listings may change. Check location eligibility and application details on the source website. Suggestions are generated from role keywords.</p>
  </div></div>
}


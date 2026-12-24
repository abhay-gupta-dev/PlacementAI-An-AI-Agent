import { useEffect, useState } from 'react'
import { ArrowUpRight, BriefcaseBusiness, Search, Sparkles } from 'lucide-react'
import JobListingCard from '../components/JobListingCard.jsx'
import DiscoveryHeader from '../components/DiscoveryHeader.jsx'
import api from '../services/api.js'

const sourceLinks = {
  'Remote OK': 'https://remoteok.com/',
  Remotive: 'https://remotive.com/',
  Jobicy: 'https://jobicy.com/',
  Arbeitnow: 'https://www.arbeitnow.com/',
  Greenhouse: 'https://www.greenhouse.com/',
  Lever: 'https://www.lever.co/',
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
    ['Unstop jobs', 'https://unstop.com/jobs'],
    ['Unstop internships', 'https://unstop.com/internships'],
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
  const [role, setRole] = useState('')
  const [location, setLocation] = useState('')
  const [early, setEarly] = useState(false)
  const [results, setResults] = useState([])
  const [notes, setNotes] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, has_more: false })
  const [query, setQuery] = useState({ role: '', location: '', early: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)

  async function search(event, page = 1, filters = { role, location, early }) {
    event?.preventDefault()
    setBusy(true)
    setError('')
    setExpanded(null)
    try {
      const { data } = await api.get('/discovery/jobs', {
        params: { q: filters.role, location: filters.location, early_career: filters.early, page, page_size: 24 }, timeout: 120000,
      })
      setResults(data.results || [])
      setNotes(data.notes || [])
      setPagination({ page: data.page, total: data.total, has_more: data.has_more })
      setQuery(filters)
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
      <label className="field-label">Role or skill<input className="field-input mt-1" value={role} onChange={e => setRole(e.target.value)} placeholder="All roles, or e.g. software engineer" maxLength={100} /></label>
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
    {!busy && !error && <p className="mb-3 text-sm text-zinc-500">{pagination.total} matching listings ? Page {pagination.page}</p>}
    <div className="job-listing-grid">{results.map(job => <JobListingCard key={job.url} job={job}>
      <button className="secondary-button" onClick={() => setExpanded(expanded === job.url ? null : job.url)}><Sparkles size={14}/> {expanded === job.url ? 'Hide preparation' : 'Preparation tips'}</button>
      {expanded === job.url && <ul className="w-full list-disc space-y-1 pl-5 text-xs">{prepFor(job).map(tip => <li key={tip}>{tip}</li>)}</ul>}
    </JobListingCard>)}</div>
    {!error && <div className="mt-5 flex items-center justify-between gap-3">
      <button className="secondary-button" disabled={busy || pagination.page <= 1} onClick={() => search(null, pagination.page - 1, query)}>Previous</button>
      <button className="secondary-button" disabled={busy || !pagination.has_more} onClick={() => search(null, pagination.page + 1, query)}>Next page</button>
    </div>}
    <p className="mt-5 text-xs text-zinc-500">Listings may change. Check location eligibility and application details on the source website. Suggestions are generated from role keywords.</p>
  </div></div>
}


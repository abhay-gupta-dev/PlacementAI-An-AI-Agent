import { useEffect, useState } from 'react'
import { ExternalLink, Link2, Plus, Save, Trash2 } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, Loading, PageHeading } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import './profiles.css'

const platforms = [
  ['LeetCode', 'Coding practice'], ['GitHub', 'Code and projects'], ['GeeksforGeeks', 'Coding practice'],
  ['Codeforces', 'Competitive programming'], ['CodeChef', 'Competitive programming'], ['Replit', 'Development workspace'],
  ['LinkedIn', 'Professional network'], ['Telegram', 'Community'], ['HackerRank', 'Coding practice'],
  ['HackerEarth', 'Coding contests'], ['AtCoder', 'Competitive programming'], ['Portfolio', 'Personal website'],
]
const normalize = label => label.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^gfg$/, 'geeksforgeeks')

function directory(links) {
  const remaining = [...links]
  const entries = platforms.map(([label, description]) => {
    const index = remaining.findIndex(link => normalize(link.label) === normalize(label))
    const existing = index < 0 ? null : remaining.splice(index, 1)[0]
    return { label, description, url: existing?.url || '', standard: true }
  })
  return [...entries, ...remaining.map(link => ({ ...link, description: 'Additional profile', standard: false }))]
}

export default function ProfilesPage() {
  const { refreshUser } = useAuth()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [dirty, setDirty] = useState(false)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    api.get('/profile/me').then(({ data }) => { setEntries(directory(data.profile_links || [])); setLoaded(true) })
      .catch(() => setError('Could not load your profiles. Please refresh the page.')).finally(() => setLoading(false))
  }, [])
  function change(index, key, value) {
    setEntries(current => current.map((entry, i) => i === index ? { ...entry, [key]: value } : entry))
    setDirty(true); setMessage(''); setError('')
  }
  async function save(event) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('')
    try {
      const links = entries.filter(entry => entry.url.trim()).map(entry => ({ label: entry.label.trim(), url: entry.url.trim() }))
      if (links.length > 30 || links.some(link => !link.label || !/^https?:\/\//i.test(link.url))) {
        setError('Add a platform name and a full http or https URL for each profile. You can save up to 30 links.'); return
      }
      const { data } = await api.put('/profile/links', { profile_links: links })
      setEntries(directory(data.profile_links)); setDirty(false); setMessage('Your profile links have been saved.')
      refreshUser().catch(() => {})
    } catch { setError('Could not save profile links. Check the URLs and try again.') }
    finally { setSaving(false) }
  }
  return <div className="animate-in">
    <PageHeading eyebrow="YOUR NETWORK" title="My platform profiles" description="Keep your coding, professional and community profile links together in one place." />
    <ErrorNotice error={error} />
    {loading ? <Loading label="Loading your profiles…" /> : loaded && <form onSubmit={save}>
      <div className="profiles-grid">{entries.map((entry, index) => <section className="card profile-directory-card" key={index}>
        <div className="profile-directory-heading"><span className="profile-directory-icon"><Link2 size={19}/></span>
          <div><h2>{entry.standard ? entry.label : 'Custom platform'}</h2><p>{entry.description}</p></div>
          {!entry.standard && <button type="button" className="secondary-button" aria-label="Remove custom platform" onClick={() => { setEntries(current => current.filter((_, i) => i !== index)); setDirty(true); setMessage('') }}><Trash2 size={15}/></button>}
        </div>
        {!entry.standard && <label className="field-label">Platform name<input className="field-input mt-1" required maxLength={60} value={entry.label} onChange={e => change(index, 'label', e.target.value)} /></label>}
        <label className="field-label">Profile URL<input type="url" className="field-input mt-1" placeholder="https://..." value={entry.url} onChange={e => change(index, 'url', e.target.value)} /></label>
        {/^https?:\/\//i.test(entry.url) && <a className="profile-open-link" href={entry.url} target="_blank" rel="noreferrer">Open profile <ExternalLink size={14}/></a>}
      </section>)}</div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" className="secondary-button" disabled={entries.length >= 30} onClick={() => { setEntries(current => [...current, { label: '', url: '', description: 'Additional profile', standard: false }]); setDirty(true); setMessage('') }}><Plus size={15}/> Add another platform</button>
        <button className="primary-button" disabled={saving || !dirty}><Save size={15}/> {saving ? 'Saving…' : 'Save links'}</button>
        {message && <span className="text-sm text-lime-300" role="status">{message}</span>}
      </div>
    </form>}
  </div>
}

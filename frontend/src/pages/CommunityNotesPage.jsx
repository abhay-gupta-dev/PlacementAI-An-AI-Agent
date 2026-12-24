import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, FileText, Upload, X } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, PageHeading } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { studyNotes } from '../data/studyNotes.js'

export default function CommunityNotesPage() {
  const { token } = useAuth()
  const [params] = useSearchParams()
  const initialSubject = params.get('subject') || ''
  const initialQuery = params.get('q') || ''
  const [filters, setFilters] = useState({ subject: initialSubject, q: initialQuery })
  const [query, setQuery] = useState(filters)
  const [results, setResults] = useState({ items: [], page: 1, total: 0 })
  const [form, setForm] = useState({ title: '', subject: '', description: '' })
  const [file, setFile] = useState(null)
  const [fileKey, setFileKey] = useState(0)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState(null)
  async function load(params, page = 1) {
    setBusy(true); setError('')
    try { setResults((await api.get('/shared-notes', { params: { ...params, page } })).data); setQuery(params) }
    catch { setError('Could not load community notes.') }
    finally { setBusy(false) }
  }
  useEffect(() => { if (token) { const next = { subject: initialSubject, q: initialQuery }; setFilters(next); load(next) } }, [token, initialSubject, initialQuery])
  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url) }, [preview])
  useEffect(() => {
    if (!preview) return
    const close = e => { if (e.key === 'Escape') setPreview(null) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [preview])
  async function upload(e) {
    e.preventDefault()
    if (!file) return
    setBusy(true); setError(''); setMessage('')
    const body = new FormData()
    for (const [key, value] of Object.entries(form)) body.append(key, value)
    body.append('file', file)
    try {
      await api.post('/shared-notes', body, { timeout: 60000 })
      setForm({ title: '', subject: '', description: '' }); setFile(null); setFileKey(k => k + 1)
      setUploadOpen(false); setFilters({ subject: '', q: '' }); setMessage('Your PDF is now available to all signed-in members.')
      await load({ subject: '', q: '' })
    } catch (err) { setError(err.response?.data?.detail || 'Could not upload the PDF.') }
    finally { setBusy(false) }
  }
  async function view(note) {
    setError('')
    try {
      const { data } = await api.get('/shared-notes/' + note.id + '/pdf', { responseType: 'blob' })
      setPreview({ title: note.title, filename: note.filename, url: URL.createObjectURL(data) })
    } catch { setError('Could not open this PDF.') }
  }
  async function remove(note) {
    if (!window.confirm('Delete your shared PDF? It will disappear for everyone.')) return
    try { await api.delete('/shared-notes/' + note.id); await load(query, results.page); setMessage('PDF deleted.') }
    catch { setError('Could not delete the PDF.') }
  }
  return <div className="animate-in">
    <Link className="secondary-button mb-4" to="/notes"><ArrowLeft size={15}/> Study library</Link>
    <PageHeading eyebrow="SHARED STUDY LIBRARY" title="Community notes" description="Share a PDF with other PlacementAI members and explore their contributions."/>
    {!token ? <Link className="primary-button" to="/login">Sign in to view community notes</Link> : <>
      <ErrorNotice error={error}/>
      {message && <p className="notice notice-success mb-3">{message}</p>}
      <button className="primary-button mb-4" onClick={() => setUploadOpen(!uploadOpen)}><Upload size={16}/> {uploadOpen ? 'Close upload form' : 'Upload notes PDF'}</button>
      {uploadOpen && <form className="card mb-5 space-y-3 p-5" onSubmit={upload}>
        <label className="field-label">Notes title<input className="field-input mt-1" required minLength={2} maxLength={160} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="DBMS normalization notes"/></label>
        <label className="field-label">Subject<input className="field-input mt-1" list="note-subjects" required minLength={2} maxLength={100} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Choose or enter a subject"/></label>
        <datalist id="note-subjects">{studyNotes.map(s => <option key={s.id} value={s.title}/>)}</datalist>
        <label className="field-label">Description<textarea className="field-input mt-1" maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Topics covered and level"/></label>
        <label className="field-label">PDF, up to 20 MB<input key={fileKey} className="field-input mt-1" type="file" accept=".pdf,application/pdf" required onChange={e => setFile(e.target.files?.[0] || null)}/></label>
        <p className="text-xs text-zinc-500">Only share notes you have permission to distribute. Your name and PDF will be visible to signed-in members.</p>
        <button className="primary-button" disabled={busy || !file}>Publish to community</button>
      </form>}
      <form className="card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]" onSubmit={e => { e.preventDefault(); load(filters) }}>
        <label className="field-label">Subject<input className="field-input mt-1" list="filter-subjects" value={filters.subject} onChange={e => setFilters({ ...filters, subject: e.target.value })} placeholder="All subjects"/></label>
        <datalist id="filter-subjects">{studyNotes.map(s => <option key={s.id} value={s.title}/>)}</datalist>
        <label className="field-label">Search<input className="field-input mt-1" value={filters.q} onChange={e => setFilters({ ...filters, q: e.target.value })} placeholder="Title or topic"/></label>
        <button className="secondary-button self-end" disabled={busy}>Search</button>
      </form>
      {busy && <p role="status" className="text-sm">Loading notes…</p>}
      {!busy && !results.items.length && <div className="empty-card">No shared PDFs found. Be the first to contribute.</div>}
      <div className="grid gap-3">{results.items.map(note => <article className="card p-5" key={note.id}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs text-violet-400">{note.subject}</p><h2 className="mt-1 text-lg font-semibold">{note.title}</h2>
            <p className="text-xs text-zinc-500">By {note.author} · {new Date(note.created_at).toLocaleDateString()}</p></div>
          <div className="flex gap-2"><button className="secondary-button" onClick={() => view(note)}><FileText size={15}/> Read PDF</button>
            {note.can_delete && <button className="secondary-button" onClick={() => remove(note)}>Delete</button>}</div>
        </div>
        {note.description && <p className="mt-3 text-sm text-zinc-500">{note.description}</p>}
      </article>)}</div>
      <div className="mt-4 flex items-center justify-between"><button className="secondary-button" disabled={busy || results.page <= 1} onClick={() => load(query, results.page - 1)}>Previous</button>
        <span className="text-xs">Page {results.page} · {results.total} PDFs</span>
        <button className="secondary-button" disabled={busy || !results.has_more} onClick={() => load(query, results.page + 1)}>Next</button></div>
    </>}
    {preview && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={() => setPreview(null)}>
      <section role="dialog" aria-modal="true" aria-label={preview.title} className="flex h-[90dvh] w-full max-w-5xl flex-col rounded-xl bg-panel p-3" onClick={e => e.stopPropagation()}>
        <header className="mb-3 flex items-center justify-between gap-2"><strong>{preview.title}</strong><div className="flex gap-2">
          <a className="secondary-button" href={preview.url} download={preview.filename}>Download</a>
          <button className="secondary-button" onClick={() => setPreview(null)} aria-label="Close PDF"><X size={16}/></button></div></header>
        <iframe title={preview.title} src={preview.url} className="min-h-0 w-full flex-1 rounded-lg"/>
      </section>
    </div>}
  </div>
}

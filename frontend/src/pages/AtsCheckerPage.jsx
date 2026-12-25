import { useState } from 'react'
import { FileUp, LoaderCircle } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, PageHeading } from '../components/Ui.jsx'
import ResumeJobMatchButton from '../components/ResumeJobMatchButton.jsx'

export default function AtsCheckerPage() {
  const [file, setFile] = useState(null)
  const [description, setDescription] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!file) return
    setBusy(true)
    setError('')
    setResult(null)
    const body = new FormData()
    body.append('file', file)
    body.append('job_description', description)
    try {
      const { data } = await api.post('/resume/check', body)
      setResult(data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not complete the resume check. Try again.')
    } finally { setBusy(false) }
  }

  return <div className="animate-in">
    <PageHeading eyebrow="RESUME STUDIO" title="ATS-style resume checker" description="Upload a text-based PDF for a transparent compatibility estimate." />
    <ErrorNotice error={error} />
    <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
      <form className="card h-fit space-y-4 p-5" onSubmit={submit}>
        <label className="upload-zone"><FileUp size={20} /><span className="mt-2 text-sm">{file?.name || 'Choose resume PDF'}</span>
          <input type="file" className="sr-only" accept=".pdf,application/pdf" onChange={e => setFile(e.target.files?.[0] || null)} />
        </label>
        <label className="field-label">Job description (optional)
          <textarea className="field-input mt-1 min-h-36" maxLength={12000} value={description} onChange={e => setDescription(e.target.value)} placeholder="Paste the role description to compare skills." />
        </label>
        <button className="primary-button" disabled={!file || busy}>{busy && <LoaderCircle size={16} className="animate-spin" />} Check resume</button>
        <ResumeJobMatchButton file={file} />
        <p className="text-xs text-zinc-500">This check uses text rules locally on the backend. It does not send the resume to an AI provider.</p>
      </form>
      <section className="card p-5" aria-live="polite">
        {!result ? <p className="text-sm text-zinc-400">{busy ? 'Checking your resume…' : 'Your score and breakdown will appear here.'}</p> : <>
          <p className="text-xs text-zinc-400">{result.label}</p>
          <p className="mt-1 text-3xl font-semibold">{result.score}/100</p>
          <p className="mt-2 text-xs text-zinc-500">This estimate does not represent an employer’s ATS result.</p>
          {!result.job_match_available && <p className="notice mt-3">No recognized job skills were supplied. The score is normalized from resume quality signals.</p>}
          <div className="mt-4 space-y-2">{result.components.map(part => <div key={part.name} className="flex justify-between gap-3 text-sm"><span>{part.name}</span><strong>{part.points}/{part.maximum}</strong></div>)}</div>
          {[['Matched skills', result.matched_skills], ['Missing or unclear skills', result.missing_skills], ['Suggestions', result.suggestions]].map(([title, values]) => values?.length > 0 && <div key={title} className="mt-5">
            <h2 className="font-semibold">{title}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-400">{values.map(value => <li key={value}>{value}</li>)}</ul>
          </div>)}
        </>}
      </section>
    </div>
  </div>
}

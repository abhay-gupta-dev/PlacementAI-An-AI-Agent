import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Check, FileUp, LoaderCircle, ShieldCheck, Sparkles } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, PageHeading } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import ResumeJobMatchButton from '../components/ResumeJobMatchButton.jsx'

export default function ResumePage() {
  const { user } = useAuth()
  const [file, setFile] = useState(null)
  const [role, setRole] = useState(user?.target_role || 'Software Engineer')
  const [description, setDescription] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    if (!file) return
    setBusy(true); setError(''); setResult(null)
    const body = new FormData()
    body.append('file', file); body.append('target_role', role); body.append('job_description', description)
    try { setResult((await api.post('/resume/analyze', body)).data) }
    catch (err) { setError(typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Resume analysis failed. Check the API configuration.') }
    finally { setBusy(false) }
  }
  return <div className="animate-in">
    <PageHeading eyebrow="RESUME STUDIO" title="Make your resume role-ready" description="Get feedback and find job listings aligned with your experience." />
    <div className="mb-5 flex flex-wrap gap-2">
      <a className="primary-button" href="https://www.overleaf.com/gallery/tagged/cv" target="_blank" rel="noopener noreferrer">Overleaf resume templates <span aria-hidden="true">↗</span></a>
      <a className="secondary-button" href="https://www.youtube.com/@JeffSu" target="_blank" rel="noopener noreferrer">Jeff Su’s YouTube channel <span aria-hidden="true">↗</span></a>
      <a className="secondary-button" href="https://www.youtube.com/watch?v=Tt08KmFfIYQ" target="_blank" rel="noopener noreferrer">Watch resume writing tips <span aria-hidden="true">↗</span></a>
      <Link className="secondary-button" to="/resume/ats">Open ATS-style checker</Link>
    </div>
    <ErrorNotice error={error}/>
    <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
      <form onSubmit={submit} className="card h-fit space-y-4 p-5 sm:p-6">
        <label className="field-label">Target role<input className="field-input mt-1" maxLength={160} value={role} onChange={e => setRole(e.target.value)}/></label>
        <label className="field-label">Job description (optional)<textarea className="field-input mt-1 min-h-32 resize-y" maxLength={12000} value={description} onChange={e => setDescription(e.target.value)} placeholder="Paste the job description to check alignment…"/></label>
        <label className="upload-zone"><FileUp size={20} className="text-lime-300"/><span className="mt-2 text-xs font-medium">{file ? file.name : 'Choose your resume PDF'}</span>
          <span className="mt-1 text-[10px] text-zinc-500">Text-based PDF · up to 5 MB</span>
          <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={e => setFile(e.target.files?.[0] || null)}/>
        </label>
        <button disabled={!file || busy} className="primary-button w-full justify-center">{busy ? <LoaderCircle size={15} className="animate-spin"/> : <Sparkles size={15}/>} {busy ? 'Reviewing resume…' : 'Analyze resume'}</button>
        <ResumeJobMatchButton file={file} role={role}/>
        <p className="flex gap-2 text-xs text-zinc-500"><ShieldCheck size={15} className="shrink-0"/> Analysis sends text to the configured Groq provider. Job matching separately saves extracted text in your assistant library when you choose it.</p>
      </form>
      <section className="card min-h-[300px] p-5 sm:p-6">
        {!result ? <div className="grid min-h-[260px] place-items-center text-center text-sm text-zinc-500">Your resume review will appear here.</div> : <>
          <div className="flex items-center justify-between border-b border-line pb-4"><h2 className="font-semibold">{result.target_role}</h2><strong className="text-xl">{result.score}/100</strong></div>
          <p className="mt-3 text-sm text-zinc-400">{result.summary}</p>
          {[['Strengths', result.strengths], ['Improvements', result.improvements?.map(x => x.issue + ': ' + x.suggested_action)], ['Missing keywords', result.missing_keywords], ['Evidence gaps', result.evidence_gaps]].map(([title, items]) =>
            items?.length > 0 && <div key={title} className="mt-5"><h3 className="font-semibold">{title}</h3><ul className="mt-2 space-y-2">{items.map((item, i) =>
              <li key={i} className="flex gap-2 text-sm text-zinc-500"><Check size={15} className="shrink-0"/>{typeof item === 'string' ? item : JSON.stringify(item)}</li>)}</ul></div>)}
          {result.bullet_rewrites?.length > 0 && <div className="mt-5"><h3 className="font-semibold">Suggested bullet rewrites</h3>{result.bullet_rewrites.map((item, i) =>
            <div key={i} className="mt-3 rounded-lg border border-line p-3 text-sm"><p>Original: {item.original}</p><p className="mt-2">{item.rewrite}</p><p className="mt-2 text-zinc-500">{item.note}</p></div>)}</div>}
          <p className="mt-5 text-xs text-zinc-500">{result.retention}</p>
        </>}
      </section>
    </div>
  </div>
}

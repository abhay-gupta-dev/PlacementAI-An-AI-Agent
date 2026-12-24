import { useEffect, useState } from 'react'
import api from '../services/api.js'

export default function AssistantPracticeTool({ onExplain }) {
  const [problems, setProblems] = useState([])
  const [slug, setSlug] = useState('')
  const [language, setLanguage] = useState('python')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  useEffect(() => {
    api.get('/practice/problems').then(({ data }) => setProblems(data.problems || []))
      .catch(() => setError('Could not load practice questions.'))
  }, [])
  async function submit(event) {
    event.preventDefault()
    setBusy(true); setError(''); setResult(null)
    try {
      const { data } = await api.post('/practice/submit', { problem_slug: slug, language, source_code: code, mode: 'submit' }, { timeout: 180000 })
      setResult(data)
    } catch (err) { setError(err.response?.data?.detail || 'Submission failed.') }
    finally { setBusy(false) }
  }
  return <form className="assistant-voice space-y-3" onSubmit={submit}>
    <h2 className="font-semibold">Practice submission</h2>
    <p className="assistant-hint">Choose a question and submit your code to the configured Judge0 service.</p>
    <select className="field-input" aria-label="Practice question" required value={slug} onChange={e => setSlug(e.target.value)}>
      <option value="">Choose a question</option>{problems.map(p => <option key={p.slug} value={p.slug}>{p.title} · {p.difficulty}</option>)}
    </select>
    <select className="field-input" aria-label="Language" value={language} onChange={e => setLanguage(e.target.value)}>
      {['python', 'java', 'c', 'cpp', 'csharp'].map(l => <option key={l}>{l}</option>)}
    </select>
    <textarea className="field-input min-h-24 font-mono" aria-label="Source code" required maxLength={50000} value={code} onChange={e => setCode(e.target.value)} placeholder="Paste your solution"/>
    <button className="primary-button" disabled={busy || !slug || !code.trim()}>{busy ? 'Submitting…' : 'Submit solution'}</button>
    {error && <p className="notice notice-error">{error}</p>}
    {result && <div className="space-y-2">
      <p className="text-sm">{result.verdict} · {result.passed_tests}/{result.total_tests} tests passed</p>
      <button type="button" className="secondary-button" onClick={() => onExplain({ slug, language, code, result })}>Ask assistant to explain</button>
    </div>}
  </form>
}

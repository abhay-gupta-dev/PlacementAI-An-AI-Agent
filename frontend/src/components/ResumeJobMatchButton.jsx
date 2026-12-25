import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BriefcaseBusiness } from 'lucide-react'
import api from '../services/api.js'

export default function ResumeJobMatchButton({ file, role = '' }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function match() {
    if (!file) return
    setBusy(true); setError('')
    const body = new FormData()
    body.append('file', file)
    try {
      const { data } = await api.post('/assistant/documents', body, { timeout: 90000 })
      navigate('/assistant', { state: {
        returnTo: '/resume', attachedDocument: data,
        initialDraft: 'Find suitable job openings based on my resume' + (role.trim() ? ' for ' + role.trim() : '') + '.',
      } })
    } catch (err) { setError(typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Could not attach your resume. Try again.') }
    finally { setBusy(false) }
  }
  return <div>
    <button type="button" className="secondary-button" disabled={!file || busy} onClick={match}>
      <BriefcaseBusiness size={15}/> {busy ? 'Attaching resume…' : 'Find matching jobs with assistant'}
    </button>
    <p className="mt-2 text-xs text-zinc-500">This saves the extracted resume text in your assistant document library for job matching.</p>
    {error && <p role="alert" className="notice notice-error mt-2">{error}</p>}
  </div>
}

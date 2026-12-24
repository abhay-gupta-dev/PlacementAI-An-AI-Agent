import { useEffect, useState } from 'react'
import { ArrowRight, LoaderCircle, Send, Trash2 } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, PageHeading } from '../components/Ui.jsx'
import VoiceInterviewControls from '../components/VoiceInterviewControls.jsx'
import InterviewVideoRecorder from '../components/InterviewVideoRecorder.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function InterviewPage() {
  const { user } = useAuth()
  const [role, setRole] = useState(user?.target_role || 'Software Engineer')
  const [type, setType] = useState('mixed')
  const [session, setSession] = useState(null)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function loadHistory() {
    try { setHistory((await api.get('/interview/sessions')).data) }
    catch { setError('Could not load interview history.') }
  }
  useEffect(() => { loadHistory() }, [])

  async function start(event) {
    event.preventDefault()
    setBusy(true); setError(''); setFeedback(null); setAnswer('')
    try {
      const { data } = await api.post('/interview/sessions', { target_role: role, interview_type: type })
      setSession({ ...data, turns: [] })
      await loadHistory()
    } catch (err) { setError(err.response?.data?.detail || 'Could not start the interview.') }
    finally { setBusy(false) }
  }
  async function submit(event) {
    event.preventDefault()
    if (!session || answer.trim().length < 20) return
    setBusy(true); setError('')
    try {
      const { data } = await api.post(`/interview/sessions/${session.id}/answer`, { answer })
      setFeedback(data.feedback)
      setSession(current => ({
        ...current, status: data.status, question: data.next_question, focus: data.next_focus,
        turn_number: data.turn_number, total_questions: data.total_questions,
        turns: [...(current.turns || []), { question: current.question, answer, feedback: data.feedback }],
      }))
      setAnswer('')
      if (data.status === 'completed') await loadHistory()
    } catch (err) { setError(err.response?.data?.detail || 'Could not save your answer.') }
    finally { setBusy(false) }
  }
  async function finish() {
    setBusy(true); setError('')
    try {
      await api.post(`/interview/sessions/${session.id}/finish`)
      setSession(current => ({ ...current, status: 'completed', question: null }))
      await loadHistory()
    } catch (err) { setError(err.response?.data?.detail || 'Could not finish the interview.') }
    finally { setBusy(false) }
  }
  async function open(id) {
    setError('')
    try {
      const { data } = await api.get(`/interview/sessions/${id}`)
      const last = data.turns.at(-1)
      const unanswered = data.status === 'active' && last && last.answer == null
      setSession({
        ...data, question: unanswered ? last.question : null, focus: unanswered ? last.focus : null,
        turn_number: data.turns.length, turns: unanswered ? data.turns.slice(0, -1) : data.turns,
      })
      setFeedback(unanswered ? data.turns.at(-2)?.feedback || null : last?.feedback || null)
      setAnswer('')
    } catch (err) { setError(err.response?.data?.detail || 'Could not open the interview.') }
  }
  async function remove(id) {
    if (!window.confirm('Delete this interview, its transcript and saved videos permanently?')) return
    try {
      await api.delete(`/interview/sessions/${id}`)
      if (session?.id === id) { setSession(null); setFeedback(null); setAnswer('') }
      await loadHistory()
    } catch { setError('Could not delete the interview.') }
  }

  return <div className="animate-in">
    <PageHeading eyebrow="INTERVIEW ROOM" title="Mock interview" description="Start with an introduction, then work through the interview one question at a time." />
    <ErrorNotice error={error} />
    <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_.6fr]">
      <section className="card min-h-[360px] p-5 sm:p-7">
        {!session ? <form onSubmit={start} className="mx-auto max-w-lg space-y-4">
          <h2 className="text-lg font-semibold">Set up your interview</h2>
          <label className="field-label">Target role
            <input required minLength={2} maxLength={160} className="field-input mt-1" value={role} onChange={e => setRole(e.target.value)} />
          </label>
          <label className="field-label">Interview focus
            <select className="field-input mt-1" value={type} onChange={e => setType(e.target.value)}>
              <option value="mixed">Mixed technical and behavioral</option>
              <option value="technical">Technical</option>
              <option value="behavioral">Behavioral / HR</option>
            </select>
          </label>
          <p className="text-xs text-zinc-400">Every session starts with your introduction. Mixed interviews cover resume discussion, aptitude, reasoning, verbal ability, coding, computer science, system design, projects and HR. AI feedback follows each answer.</p>
          <button disabled={busy} className="primary-button">{busy ? <LoaderCircle size={15} className="animate-spin" /> : <ArrowRight size={15} />} Start interview</button>
        </form> : <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div><p className="text-xs text-zinc-400">{session.interview_type} · {session.status}</p>
              <h2 className="mt-1 font-semibold">{session.target_role}</h2></div>
            {session.status === 'active' ? <button disabled={busy} className="secondary-button" onClick={finish}>Finish interview</button> :
              <button className="secondary-button" onClick={() => { setSession(null); setFeedback(null); setAnswer('') }}>New interview</button>}
          </div>
          {session.question && <div className="mt-5 rounded-xl border border-line bg-black/20 p-5">
            <p className="text-xs text-zinc-400">Question {session.turn_number} of {session.total_questions || 5} {session.focus ? '· ' + session.focus : ''}</p>
            <progress className="interview-progress" value={session.turn_number} max={session.total_questions || 5} aria-label="Interview progress" />
            <p className="mt-2 text-lg leading-relaxed">{session.question}</p>
          </div>}
          <VoiceInterviewControls key={`voice-${session.id}`} question={session.question} active={session.status === 'active'}
            onTranscript={text => setAnswer(previous => (previous + ' ' + text).trim().slice(0, 8000))} />
          {session.status === 'active' && session.question && <form onSubmit={submit}>
            <label className="field-label">Your answer
              <textarea className="field-input mt-1 min-h-32" maxLength={8000} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Type or dictate your answer…" />
            </label>
            <button className="primary-button mt-3" disabled={busy || answer.trim().length < 20}><Send size={15} /> Submit answer</button>
          </form>}
          {feedback && <section className="mt-5 rounded-xl border border-line p-4">
            <h3 className="font-semibold">Feedback · {feedback.score}/10</h3>
            {[['Strengths', feedback.strengths], ['Improvements', feedback.improvements], ['Answer outline', feedback.ideal_answer_outline]].map(([label, values]) =>
              values?.length > 0 && <div key={label} className="mt-3"><p className="text-xs font-semibold">{label}</p>
                <ul className="mt-1 list-disc pl-5 text-xs text-zinc-400">{values.map((value, i) => <li key={i}>{value}</li>)}</ul></div>)}
          </section>}
          <InterviewVideoRecorder key={`video-${session.id}`} sessionId={session.id} active={session.status === 'active'} />
          {session.turns?.length > 0 && <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold">Interview transcript</summary>
            <div className="mt-3 space-y-3">{session.turns.map((turn, i) => <div key={i} className="rounded-lg border border-line p-3">
              <p className="text-sm font-medium">{i + 1}. {turn.question}</p><p className="mt-2 whitespace-pre-wrap text-sm text-zinc-400">{turn.answer || 'No answer recorded.'}</p>
            </div>)}</div>
          </details>}
        </>}
      </section>
      <aside className="card p-5">
        <h2 className="font-semibold">Past interviews</h2>
        {history.length === 0 && <p className="mt-3 text-xs text-zinc-400">Your sessions will appear here.</p>}
        <div className="mt-3 space-y-2">{history.map(item => <div key={item.id} className="flex items-center gap-2 rounded-lg border border-line p-3">
          <button className="flex-1 text-left" onClick={() => open(item.id)}><span className="block text-sm font-medium">{item.target_role}</span>
            <span className="text-xs text-zinc-400">{item.interview_type} · {item.status} · {item.turn_count} answers</span></button>
          <button className="secondary-button" aria-label="Delete interview" onClick={() => remove(item.id)}><Trash2 size={15} /></button>
        </div>)}</div>
      </aside>
    </div>
  </div>
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, ExternalLink } from 'lucide-react'

function CodeBlock({ text }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch { setCopied(false) }
  }
  return <div className="relative my-3"><button type="button" className="assistant-icon absolute right-2 top-2" onClick={copy} aria-label="Copy code">{copied ? <Check size={15}/> : <Copy size={15}/>}</button><pre className="overflow-x-auto pr-10"><code>{text}</code></pre></div>
}

function InlineText({ text }) {
  const parts = text.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>]+)/g)
  return parts.map((part, index) => {
    const markdown = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)
    const url = markdown?.[2] || (/^https?:\/\//.test(part) ? part.replace(/[.,;!?]+$/, '') : '')
    if (!url) return <span key={index}>{part.replace(/\*\*(.*?)\*\*/g, '$1')}</span>
    return <span key={index}><a className="assistant-tool-link" href={url} target="_blank" rel="noopener noreferrer">{markdown?.[1] || url}</a>
      {!markdown && part.slice(url.length)}</span>
  })
}

export function MessageText({ text }) {
  return <div className="assistant-message-text">{String(text || '').split(String.fromCharCode(96).repeat(3)).map((part, index) =>
    index % 2 ? <CodeBlock key={index} text={part.replace(/^\w*\n/, '')}/> :
      <div key={index} className="whitespace-pre-wrap">{part.split('\n').map((line, i) =>
        /^#{1,4} /.test(line) ? <strong className="mt-2 block" key={i}>{line.replace(/^#{1,4} /, '')}</strong> :
          <span key={i}><InlineText text={line}/>{'\n'}</span>)}</div>)}</div>
}

function AptitudeCard({ question, onPrepare }) {
  const [choice, setChoice] = useState('')
  return <article className="rounded-lg border border-line p-3"><strong>{question.question}</strong><p className="text-xs text-zinc-500">{question.category} · {question.difficulty}</p>
    <fieldset className="mt-2 space-y-1">{question.options.map((option, i) => <label key={i} className="flex gap-2 text-sm"><input type="radio" name={'aptitude-' + question.question_id} checked={choice === String(i)} onChange={() => setChoice(String(i))}/>{option}</label>)}</fieldset>
    <button type="button" className="secondary-button mt-3" disabled={choice === ''} onClick={() => onPrepare?.('Evaluate aptitude question ' + question.question_id + ' with selected answer index ' + choice + ' and save my result.')}>Prepare evaluation</button>
  </article>
}

export function ToolResults({ tools = {}, activity = [], onPrepare }) {
  return <div className="space-y-2">
    {activity.length > 0 && <div className="rounded-lg border border-line p-3"><p className="text-xs font-semibold">Agent activity</p>
      {activity.map((item, i) => <p key={i} className="mt-1 text-xs text-zinc-500">{typeof item === 'string' ? item : item.name.replaceAll('_', ' ') + ' · ' + item.status + ' · ' + item.duration_ms + ' ms'}</p>)}</div>}
    {tools.jobs?.map((job, i) => <article key={i} className="rounded-lg border border-line p-3"><strong>{job.title}</strong><p className="text-xs text-zinc-500">{job.company} · {job.location} · {job.provider}{job.published_date ? ' · ' + job.published_date : ''}</p>
      {job.matched_skills?.length > 0 && <p className="mt-2 text-xs text-emerald-500">Matching skills · {job.matched_skills.join(', ')}</p>}
      {job.location_match === false && <p className="mt-1 text-xs text-amber-500">Outside your preferred location</p>}
      {/^https?:\/\//i.test(job.job_url || '') && <a className="assistant-tool-link" href={job.job_url} target="_blank" rel="noopener noreferrer">Open listing <ExternalLink size={13}/></a>}</article>)}
    {tools.platforms?.map(platform => <article key={platform.name} className="rounded-lg border border-line p-3"><strong>{platform.name}</strong><p className="mt-1 text-sm text-zinc-500">{platform.description}</p>
      <a className="assistant-tool-link" href={platform.url} target="_blank" rel="noopener noreferrer">Visit {platform.name} <ExternalLink size={13}/></a></article>)}
    {tools.resources?.map(resource => /^https?:\/\//i.test(resource.url || '') && <article key={resource.url} className="rounded-lg border border-line p-3">
      <strong>{resource.name}</strong><p className="mt-1 text-sm text-zinc-500">{resource.description}</p>
      <a className="assistant-tool-link" href={resource.url} target="_blank" rel="noopener noreferrer">Open {resource.name} <ExternalLink size={13}/></a>
    </article>)}
    {tools.questions?.map(q => <article key={q.slug} className="rounded-lg border border-line p-3"><strong>{q.title}</strong><p className="text-xs text-zinc-500">{q.difficulty} · {q.topic}</p>{q.statement && <p className="mt-2 text-sm">{q.statement}</p>}
      <Link className="assistant-tool-link" to={'/practice/' + q.slug}>Open practice</Link></article>)}
    {tools.aptitude?.map(q => <AptitudeCard key={q.question_id} question={q} onPrepare={onPrepare}/>)}
    {tools.evaluation && <p className="rounded-lg border border-line p-3 text-sm">{tools.evaluation.correct ? 'Correct' : 'Incorrect'} · {tools.evaluation.explanation}</p>}
    {tools.progress && <article className="rounded-lg border border-line p-3"><strong>Recorded progress</strong><p className="text-sm">Coding acceptance: {tools.progress.coding_acceptance_rate == null ? 'No submissions' : tools.progress.coding_acceptance_rate + '%'}</p>
      {Object.entries(tools.progress.completed_by_type || {}).map(([type, count]) => <p key={type} className="text-xs text-zinc-500">{type}: {count}</p>)}</article>}
    {tools.study_plan && <article className="rounded-lg border border-line p-3"><strong>{tools.study_plan.goal}</strong><div className="max-h-64 overflow-y-auto">{tools.study_plan.days.map(day => <p key={day.day} className="mt-2 text-sm">Day {day.day} · {day.topic} · {day.minutes} min</p>)}</div></article>}
    {tools.execution && <article className="rounded-lg border border-line p-3"><strong>Execution · {tools.execution.verdict}</strong><p className="text-xs text-zinc-500">{tools.execution.runtime_ms ?? '—'} ms · {tools.execution.memory_kb ?? '—'} KB</p><pre className="overflow-x-auto text-xs">{tools.execution.stdout || 'No standard output'}</pre>{tools.execution.stderr && <pre className="overflow-x-auto text-xs text-rose-500">{tools.execution.stderr}</pre>}</article>}
    {tools.recommendations && <article className="rounded-lg border border-line p-3"><strong>Practice recommendations</strong><p className="text-xs text-zinc-500">{tools.recommendations.basis} · {tools.recommendations.minutes} min</p>{tools.recommendations.coding?.map(q => <Link className="assistant-tool-link" key={q.slug} to={'/practice/' + q.slug}>{q.title} · {q.difficulty}</Link>)}{tools.recommendations.interviews && <p className="text-sm">{tools.recommendations.interviews}</p>}</article>}
    {tools.weak_topics?.length > 0 && <article className="rounded-lg border border-line p-3"><strong>Topics to review</strong>{tools.weak_topics.map(t => <p key={t.topic} className="text-sm">{t.topic} · {t.attempts} recorded attempts</p>)}</article>}
    {tools.resume_analysis && <article className="rounded-lg border border-line p-3"><strong>ATS-style estimate · {tools.resume_analysis.score}/100</strong><p className="text-xs text-zinc-500">{tools.resume_analysis.note}</p>{tools.resume_analysis.suggestions?.map(s => <p key={s} className="mt-1 text-sm">{s}</p>)}</article>}
    {tools.company_preparation && <article className="rounded-lg border border-line p-3"><strong>{tools.company_preparation.company} · {tools.company_preparation.role}</strong><p className="text-sm">{tools.company_preparation.topics.join(' · ')}</p><p className="text-xs text-zinc-500">{tools.company_preparation.limitations}</p></article>}
    {tools.goal && <p className="rounded-lg border border-line p-3 text-sm">Goal: {tools.goal.goal} · {tools.goal.status}</p>}
    {tools.interview_evaluation && <article className="rounded-lg border border-line p-3"><strong>Interview feedback</strong><p className="text-sm">Score: {tools.interview_evaluation.feedback?.score}/10</p>{tools.interview_evaluation.next_question && <p className="text-sm">Next: {tools.interview_evaluation.next_question}</p>}</article>}
    {tools.verdict && <article className="rounded-lg border border-line p-3 text-sm">Submission · {tools.verdict} · {tools.passed_tests}/{tools.total_tests} tests</article>}
    {tools.interview && <article className="rounded-lg border border-line p-3"><strong>Interview session #{tools.interview.id}</strong><p className="text-sm">{tools.interview.question}</p><Link className="assistant-tool-link" to="/interview">Open interviews</Link></article>}
    {tools.shared_notes?.map(note => <Link key={note.id} className="assistant-tool-link" to={'/notes/community?subject=' + encodeURIComponent(note.subject) + '&q=' + encodeURIComponent(note.title)}>{note.title} · {note.subject}</Link>)}
  </div>
}

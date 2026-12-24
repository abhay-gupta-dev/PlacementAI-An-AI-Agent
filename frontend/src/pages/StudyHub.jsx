import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Code2, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import DiscoveryHeader from '../components/DiscoveryHeader.jsx'
import codingQuestions from '../data/codingQuestions.json'
import { aptitudeQuestions } from '../data/aptitudeQuestions.js'

const categories = ['All categories', ...new Set(aptitudeQuestions.map(q => q.category))]
const storageKey = 'placementai_study_progress'

function readProgress() {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) || '{}')
    return { answers: value.answers || {}, drafts: value.drafts || {}, solved: value.solved || {} }
  } catch { return { answers: {}, drafts: {}, solved: {} } }
}

export default function StudyHub() {
  const [params] = useSearchParams()
  const [progress, setProgress] = useState(readProgress)
  const [tab, setTab] = useState(params.get('section') === 'coding' ? 'Coding challenges' : 'Aptitude & CS')
  const [category, setCategory] = useState('All categories')
  const [difficulty, setDifficulty] = useState('All levels')
  const [index, setIndex] = useState(0)
  const [hint, setHint] = useState(false)
  const [storageError, setStorageError] = useState(false)
  useEffect(() => {
    setTab(params.get('section') === 'coding' ? 'Coding challenges' : 'Aptitude & CS')
    setIndex(0)
    setHint(false)
  }, [params])
  function save(next) {
    setProgress(next)
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); setStorageError(false) }
    catch { setStorageError(true) }
  }
  const items = tab === 'Aptitude & CS'
    ? aptitudeQuestions.map((q, id) => ({ ...q, id })).filter(q => category === 'All categories' || q.category === category)
    : codingQuestions.filter(q => difficulty === 'All levels' || q.difficulty === difficulty)
  const item = items[index]
  const chosen = item && progress.answers[item.id]
  const answered = item && Number.isInteger(chosen)
  const correctCount = aptitudeQuestions.filter((q, id) => progress.answers[id] === q.answer).length
  const attemptedCount = aptitudeQuestions.filter((q, id) => Number.isInteger(progress.answers[id])).length
  const completedCount = codingQuestions.filter(q => progress.solved[q.slug]).length
  function reviewMissed() {
    const missed = aptitudeQuestions.findIndex((q, id) => Number.isInteger(progress.answers[id]) && progress.answers[id] !== q.answer)
    if (missed < 0) return
    setTab('Aptitude & CS')
    setCategory('All categories')
    move(missed)
  }
  function move(next) { setIndex(next); setHint(false) }
  return <div className="guest-workspace"><div className="guest-container">
    <DiscoveryHeader />
    <section className="dashboard-orbit"><div><p className="auth-kicker"><span /> PLACEMENT PREPARATION</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Study library</h1>
      <p className="mt-3 text-sm text-zinc-400">Practise aptitude, reasoning, computer science and coding challenges.</p>
    </div></section>
    <div className="mb-5"><Link className="secondary-button" to="/resources/practice">Explore LeetCode and GeeksforGeeks</Link></div>
    <section className="card mb-5 p-5" aria-label="Study progress">
      <div className="grid gap-4 sm:grid-cols-3">
        <div><p className="text-xs text-zinc-400">Aptitude attempted</p><p className="mt-1 text-xl font-semibold">{attemptedCount} / {aptitudeQuestions.length}</p></div>
        <div><p className="text-xs text-zinc-400">Currently correct</p><p className="mt-1 text-xl font-semibold">{attemptedCount ? Math.round(correctCount / attemptedCount * 100) : 0}%</p></div>
        <div><p className="text-xs text-zinc-400">Coding self-reviewed</p><p className="mt-1 text-xl font-semibold">{completedCount} / {codingQuestions.length}</p></div>
      </div>
      {attemptedCount > correctCount && <button className="secondary-button mt-4" onClick={reviewMissed}>Review missed questions</button>}
    </section>
    <div className="mb-5 flex flex-wrap gap-2">{['Aptitude & CS', 'Coding challenges'].map((name, i) =>
      <button key={name} className={tab === name ? 'primary-button' : 'secondary-button'} onClick={() => { setTab(name); move(0) }}>
        {i ? <Code2 size={15} /> : <BookOpen size={15} />}{name}
      </button>)}</div>
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-400">Question {items.length ? index + 1 : 0} of {items.length}</p>
        {tab === 'Aptitude & CS' ?
          <select aria-label="Question category" className="field-input w-auto" value={category} onChange={e => { setCategory(e.target.value); move(0) }}>{categories.map(c => <option key={c}>{c}</option>)}</select> :
          <select aria-label="Coding difficulty" className="field-input w-auto" value={difficulty} onChange={e => { setDifficulty(e.target.value); move(0) }}>{['All levels', 'Easy', 'Medium', 'Hard'].map(c => <option key={c}>{c}</option>)}</select>}
      </div>
      {storageError && <p className="notice notice-error mt-3">Browser storage is unavailable. Progress is kept in memory.</p>}
      {item && (tab === 'Aptitude & CS' ? <>
        <p className="mt-5 text-xs text-violet-300">{item.category}</p>
        <h2 className="mt-2 text-xl font-semibold">{item.question}</h2>
        <div className="mt-5 grid gap-2">{item.options.map((option, i) =>
          <button key={option} className={`study-option ${answered && i === item.answer ? 'correct' : ''} ${answered && chosen === i && i !== item.answer ? 'incorrect' : ''}`}
            onClick={() => save({ ...progress, answers: { ...progress.answers, [item.id]: i } })}>
            <span>{String.fromCharCode(65 + i)}.</span> {option}
          </button>)}</div>
        {answered && <div className="notice mt-4"><div><strong>{chosen === item.answer ? 'Correct' : 'Try again'}</strong><p>{item.explanation}</p></div></div>}
      </> : <>
        <p className="mt-5 text-xs text-violet-300">{item.topic} · {item.difficulty}</p>
        <h2 className="mt-2 text-xl font-semibold">{item.title}</h2>
        <p className="mt-3 text-sm leading-7 text-zinc-300">{item.statement}</p>
        <p className="mt-3 text-xs text-zinc-400"><strong>Input</strong> · {item.input_format}</p>
        <p className="mt-2 text-xs text-zinc-400"><strong>Output</strong> · {item.output_format}</p>
        <p className="mt-2 text-xs text-zinc-400"><strong>Constraints</strong> · {item.constraints}</p>
        {item.examples.map((example, i) => <div key={i} className="mt-3 grid gap-3 rounded-lg bg-black/20 p-3 sm:grid-cols-2">
          <div><p className="text-xs text-zinc-500">Example input</p><pre className="mt-1 text-xs text-zinc-300">{example.input}</pre></div>
          <div><p className="text-xs text-zinc-500">Expected output</p><pre className="mt-1 text-xs text-zinc-300">{example.output}</pre></div>
        </div>)}
        <button className="secondary-button mt-4" onClick={() => setHint(!hint)}>{hint ? 'Hide topic hints' : 'Show topic hints'}</button>
        {hint && <p className="mt-2 text-xs text-zinc-400">Consider these techniques · {item.tags.join(' · ')}</p>}
        <label className="field-label mt-4">Solution draft
          <textarea spellCheck={false} className="field-input mt-2 min-h-40 font-mono" placeholder="Write your approach or code here..."
            value={progress.drafts[item.slug] || ''} onChange={e => save({ ...progress, drafts: { ...progress.drafts, [item.slug]: e.target.value } })} />
        </label>
        <p className="mt-2 text-xs text-zinc-500">Guest drafts are self-reviewed. Code execution is available in the account coding workspace when a runner is configured.</p>
        <button className="secondary-button mt-3" onClick={() => save({ ...progress, solved: { ...progress.solved, [item.slug]: !progress.solved[item.slug] } })}>
          <CheckCircle2 size={15} /> {progress.solved[item.slug] ? 'Marked complete' : 'Mark self-reviewed'}
        </button>
      </>)}
      <div className="mt-6 flex justify-between border-t border-line pt-4">
        <button className="secondary-button" disabled={index === 0} onClick={() => move(index - 1)}><ChevronLeft size={15} /> Previous</button>
        <button className="secondary-button" disabled={index >= items.length - 1} onClick={() => move(index + 1)}>Next <ChevronRight size={15} /></button>
      </div>
    </div>
    <p className="mt-4 text-xs text-zinc-500">Progress and drafts are saved for this browser tab session. Questions are original practice exercises.</p>
  </div></div>
}


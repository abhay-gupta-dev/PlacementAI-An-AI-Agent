import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import DiscoveryHeader from '../components/DiscoveryHeader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { buildAptitudeBank } from '../data/aptitudeBank.js'

const categories = [
  ['quantitative', 'Quantitative aptitude'],
  ['reasoning', 'Logical reasoning'],
  ['verbal', 'Verbal ability'],
]
const bank = buildAptitudeBank()
const storageKey = 'placementai_aptitude_answers'

function readAnswers() {
  try { return JSON.parse(sessionStorage.getItem(storageKey) || '{}') || {} } catch { return {} }
}

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export default function AptitudePage() {
  const { category = 'quantitative' } = useParams()
  const { token } = useAuth()
  const valid = categories.some(([key]) => key === category)
  return <div className="guest-workspace"><div className="guest-container">
    <DiscoveryHeader />
    <section className="dashboard-orbit"><div>
      <p className="auth-kicker"><span /> PLACEMENT PREPARATION</p>
      <h1 className="mt-2 text-3xl font-semibold">Aptitude, reasoning & verbal practice</h1>
      <p className="mt-3 text-sm text-zinc-400">Practice original exercises by topic with explanations and session progress.</p>
    </div></section>
    <nav aria-label="Aptitude categories" className="mb-5 flex flex-wrap gap-2">
      {categories.map(([key, label]) => <Link key={key} to={`/aptitude/${key}`} aria-current={category === key ? 'page' : undefined}
        className={category === key ? 'primary-button' : 'secondary-button'}>{label}</Link>)}
    </nav>
    {valid ? <PracticeSet key={category} category={category} /> : <p className="notice">Choose a practice category above.</p>}
    <section className="card mt-5 p-5">
      <h2 className="font-semibold">Additional preparation resources</h2>
      <p className="mt-2 text-xs text-zinc-400">Explore external lessons and practice on the publisher’s site.</p>
      <a className="secondary-button mt-3" href="https://prepinsta.com/complete-aptitude-preparation/" target="_blank" rel="noreferrer">PrepInsta aptitude resources ↗</a>
    </section>
    <p className="mt-4 text-xs text-zinc-500">{token ? 'Practice answers are saved in this browser tab.' : 'Guest answers are saved in this browser tab.'}</p>
  </div></div>
}

function PracticeSet({ category }) {
  const [answers, setAnswers] = useState(readAnswers)
  const [topic, setTopic] = useState('All topics')
  const [level, setLevel] = useState('All levels')
  const [order, setOrder] = useState(null)
  const [index, setIndex] = useState(0)
  const all = useMemo(() => bank.filter(q => q.category === category), [category])
  const topics = useMemo(() => [...new Set(all.map(q => q.topic))], [all])
  const items = (order || all).filter(q => (topic === 'All topics' || q.topic === topic) && (level === 'All levels' || q.level === level))
  const item = items[index]
  const chosen = item ? answers[item.id] : undefined
  const attempted = all.filter(q => Number.isInteger(answers[q.id])).length
  const correct = all.filter(q => answers[q.id] === q.answer).length

  function choose(value) {
    const next = { ...answers, [item.id]: value }
    setAnswers(next)
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)) } catch {}
  }
  return <section className="card p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-zinc-400">{attempted} of {all.length} attempted · {correct} correct</p>
      <label className="field-label">Topic
        <select className="field-input mt-1" value={topic} onChange={e => { setTopic(e.target.value); setIndex(0) }}>
          {['All topics', ...topics].map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="field-label">Difficulty
        <select className="field-input mt-1" value={level} onChange={e => { setLevel(e.target.value); setOrder(null); setIndex(0) }}>
          {['All levels', 'Beginner', 'Intermediate', 'Advanced', 'Challenge'].map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
    </div>
    {item && <>
      <p className="mt-5 text-xs text-violet-300">{item.level} · {item.topic} · Question {index + 1} of {items.length}</p>
      <h2 className="mt-2 text-xl font-semibold">{item.question}</h2>
      <div className="mt-4 grid gap-2">{item.options.map((option, i) =>
        <button key={i} type="button" className={`study-option ${Number.isInteger(chosen) && i === item.answer ? 'correct' : ''} ${chosen === i && i !== item.answer ? 'incorrect' : ''}`}
          onClick={() => choose(i)}><span>{String.fromCharCode(65 + i)}.</span> {option}</button>)}</div>
      {Number.isInteger(chosen) && <div className="notice mt-4"><div><strong>{chosen === item.answer ? 'Correct' : 'Review the answer'}</strong><p>{item.explanation}</p></div></div>}
    </>}
    <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-line pt-4">
      <button className="secondary-button" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
      <button className="secondary-button" onClick={() => { setOrder(shuffle(all)); setIndex(0) }}>Shuffle</button>
      <button className="secondary-button" disabled={index >= items.length - 1} onClick={() => setIndex(index + 1)}>Next</button>
    </div>
  </section>
}

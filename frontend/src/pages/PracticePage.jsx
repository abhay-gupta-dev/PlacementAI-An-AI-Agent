import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock3, Code2, Search } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import questions from '../data/platformQuestions.json'
import { platformOptions } from '../data/platformLinks.js'
import { usePracticeHistory } from '../services/usePracticeHistory.js'
import { PageHeading } from '../components/Ui.jsx'

let catalogPromise
function useCatalog() {
  const [catalog, setCatalog] = useState(questions)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    catalogPromise ||= Promise.all([import('../data/leetcodeCatalog.json'), import('../data/codeforcesCatalog.json')])
      .then(([leetcode, codeforces]) => [...leetcode.default, ...codeforces.default, ...questions])
    catalogPromise.then(rows => { if (active) setCatalog(rows) })
      .catch(() => {}).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  return { catalog, loading }
}
const pageSize = 20

function Difficulty({ value }) {
  const color = value === 'Easy' ? 'text-emerald-500 bg-emerald-500/10' : value === 'Hard' ? 'text-rose-500 bg-rose-500/10' : 'text-amber-500 bg-amber-500/10'
  return <span className={'rounded-full px-2.5 py-1 text-xs font-medium ' + color}>{value}</span>
}

export default function PracticePage() {
  const { slug } = useParams()
  return slug ? <QuestionDetail key={slug} slug={slug}/> : <QuestionLibrary/>
}

function QuestionLibrary() {
  const { catalog, loading } = useCatalog()
  const topics = useMemo(() => [...new Set(catalog.map(question => question.topic))].sort(), [catalog])
  const { records } = usePracticeHistory()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'history' ? 'history' : 'questions'
  const [search, setSearch] = useState('')
  const [topic, setTopic] = useState('All topics')
  const [difficulty, setDifficulty] = useState('All levels')
  const [platformFilter, setPlatformFilter] = useState('All platforms')
  const [status, setStatus] = useState('All statuses')
  const [page, setPage] = useState(1)
  const completed = useMemo(() => new Set(records.map(record => record.slug)), [records])
  const filtered = catalog.filter(question => {
    const text = [question.number, question.title, question.topic, ...question.tags].join(' ').toLowerCase()
    return text.includes(search.trim().toLowerCase()) && (platformFilter === 'All platforms' || (question.platform || 'PlacementAI') === platformFilter) && (topic === 'All topics' || question.topic === topic) &&
      (difficulty === 'All levels' || question.difficulty === difficulty) &&
      (status === 'All statuses' || (status === 'Completed' ? completed.has(question.slug) : !completed.has(question.slug)))
  })
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pages)
  function filter(setter, value) { setter(value); setPage(1) }

  return <div className="animate-in">
    <PageHeading eyebrow="CODING PRACTICE" title="Coding workspace" description="Browse 1,000 LeetCode and 1,000 Codeforces links alongside original practice questions. Solve on the source platform and record your progress."/>
    <section className="card mb-5 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm text-zinc-500">Questions completed</p><p className="mt-1 text-2xl font-semibold">{completed.size} <span className="text-sm font-normal text-zinc-500">/ {catalog.length}</span></p></div>
        <div className="flex gap-2">
          <button className={tab === 'questions' ? 'primary-button' : 'secondary-button'} onClick={() => setParams({})}><Code2 size={16}/> Questions</button>
          <button className={tab === 'history' ? 'primary-button' : 'secondary-button'} onClick={() => setParams({ tab: 'history' })}><Clock3 size={16}/> History ({records.length})</button>
        </div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-500/20"><div className="h-full rounded-full bg-lime-400" style={{ width: Math.min(100, completed.size / catalog.length * 100) + '%' }}/></div>
      <p className="mt-2 text-xs text-zinc-500">Completion is self-reported and saved in this browser for your account.</p>
    </section>
    {tab === 'history' ? <HistoryList records={records} catalog={catalog}/> : <>
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-48 flex-1"><Search size={16} className="absolute left-3 top-3 text-zinc-500"/><input className="field-input w-full !pl-9" placeholder="Search questions" value={search} onChange={event => filter(setSearch, event.target.value)}/></label>
        <select aria-label="Platform" className="field-input w-auto" value={platformFilter} onChange={event => filter(setPlatformFilter, event.target.value)}>{['All platforms', 'LeetCode', 'Codeforces', 'PlacementAI'].map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Topic" className="field-input w-auto" value={topic} onChange={event => filter(setTopic, event.target.value)}><option>All topics</option>{topics.map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Difficulty" className="field-input" value={difficulty} onChange={event => filter(setDifficulty, event.target.value)}>{['All levels', 'Easy', 'Medium', 'Hard'].map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Completion status" className="field-input" value={status} onChange={event => filter(setStatus, event.target.value)}>{['All statuses', 'Completed', 'Not completed'].map(item => <option key={item}>{item}</option>)}</select>
      </div>
      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[4rem_1fr_9rem_6rem] gap-3 border-b border-line px-4 py-3 text-xs text-zinc-500 sm:grid"><span>#</span><span>Question</span><span>Topic</span><span>Difficulty</span></div>
        {filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(question => <Link key={question.slug} to={'/practice/' + question.slug} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 border-b border-line px-4 py-3.5 transition hover:bg-zinc-500/10 sm:grid-cols-[4rem_1fr_9rem_6rem]">
          <span className="text-sm tabular-nums text-zinc-500">{question.number}</span>
          <span className="flex items-center gap-2 font-medium">{completed.has(question.slug) && <CheckCircle2 size={16} className="shrink-0 text-emerald-500"/>}{question.title}</span>
          <span className="hidden text-xs text-zinc-500 sm:block">{question.topic}</span><span><Difficulty value={question.difficulty}/></span>
        </Link>)}
        {!filtered.length && <p className="p-5 text-sm text-zinc-500">No questions match these filters.</p>}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm"><span className="text-zinc-500">{filtered.length} questions · Page {currentPage} of {pages}</span><div className="flex gap-2"><button className="secondary-button disabled:opacity-40" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button><button className="secondary-button disabled:opacity-40" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</button></div></div>
    </>}
  </div>
}

function HistoryList({ records, catalog }) {
  return <section className="card p-4 sm:p-5"><h2 className="text-lg font-semibold">Completion history</h2>
    {records.length ? <div className="mt-3 divide-y divide-line">{records.map(record => {
      const question = catalog.find(item => item.slug === record.slug)
      return <Link key={record.slug} to={'/practice/' + encodeURIComponent(record.slug)} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:underline"><span className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-500"/>{question ? `${question.number}. ${question.title}` : record.slug.replace(/^(lc|cf)-/, '').replaceAll('-', ' ')}</span><span className="text-xs text-zinc-500">{record.platform || 'Practice'} · {new Date(record.completedAt).toLocaleString()}</span></Link>
    })}</div> : <p className="mt-3 text-sm text-zinc-500">No completed questions yet. Open a question and mark it completed after solving it.</p>}
  </section>
}

function QuestionDetail({ slug }) {
  const { catalog, loading } = useCatalog()
  const question = catalog.find(item => item.slug === slug)
  const { records, update } = usePracticeHistory()
  const [platform, setPlatform] = useState(slug.startsWith('cf-') ? 'Codeforces' : 'LeetCode')
  const [error, setError] = useState('')
  if (!question && loading && (slug.startsWith('lc-') || slug.startsWith('cf-'))) return <p role="status">Loading question…</p>
  if (!question) return <div className="card p-5"><p>Question not found.</p><Link className="secondary-button mt-4" to="/practice">Back to questions</Link></div>
  const record = records.find(item => item.slug === slug)
  function change(complete) {
    setError(update(slug, platform, complete) ? '' : 'Could not save progress in this browser. Check your storage settings and try again.')
  }
  return <div className="animate-in space-y-5">
    <Link to="/practice" className="secondary-button"><ArrowLeft size={16}/> Back to questions</Link>
    <section className="card p-5 sm:p-6"><div className="flex flex-wrap items-center gap-3"><span className="text-sm text-zinc-500">#{question.number}</span><Difficulty value={question.difficulty}/></div>
      <h1 className="mt-3 text-2xl font-semibold">{question.title}</h1><p className="mt-2 text-xs text-zinc-500">{question.topic} · {question.tags.join(' · ')}</p>
      {question.statement ? <p className="mt-5 leading-relaxed">{question.statement}</p> : <p className="mt-5 text-sm text-zinc-500">Open the source to read the full statement, examples and constraints.</p>}
    </section>
    <section className="card p-5 sm:p-6"><h2 className="text-lg font-semibold">Choose a solving platform</h2><p className="mt-1 text-sm text-zinc-500">Related problems may have different inputs or rules. Some links open a platform search.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{(question.source_url ? [{ name: question.platform, url: question.source_url }, ...platformOptions(question).filter(option => option.name !== question.platform)] : platformOptions(question)).map(option => <a key={option.name} href={option.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-xl border border-line p-4 hover:bg-zinc-500/10"><span><span className="block font-medium">{option.name}</span><span className="text-xs text-zinc-500">{option.url === question.source_url ? 'Open original problem' : option.search ? 'Search for related problems' : 'Open related problem'}</span></span><ArrowUpRight size={18}/></a>)}</div>
    </section>
    <section className="card p-5 sm:p-6"><h2 className="text-lg font-semibold">Completion</h2>
      {record ? <><p className="mt-2 flex items-center gap-2 text-sm text-emerald-500"><CheckCircle2 size={17}/> Completed on {record.platform} · {new Date(record.completedAt).toLocaleString()}</p><button className="secondary-button mt-4" onClick={() => change(false)}>Undo completion</button></> : <><p className="mt-1 text-sm text-zinc-500">After solving, return here and mark the question completed.</p><div className="mt-4 flex flex-wrap gap-3"><select aria-label="Solved on platform" className="field-input" value={platform} onChange={event => setPlatform(event.target.value)}>{['LeetCode', 'GeeksforGeeks', 'Codeforces', 'CodeChef', 'Other'].map(item => <option key={item}>{item}</option>)}</select><button className="primary-button" onClick={() => change(true)}><CheckCircle2 size={16}/> Mark completed</button></div></>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-500">{error}</p>}
      <Link className="mt-4 inline-block text-sm underline" to="/practice?tab=history">View completion history</Link>
    </section>
  </div>
}

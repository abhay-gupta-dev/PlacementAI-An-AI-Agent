import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Check, Search, Youtube, ExternalLink } from 'lucide-react'
import { studyNotes } from '../data/studyNotes.js'
import { videoResources } from '../data/videoResources.js'
import { noteWalkthroughs } from '../data/noteWalkthroughs.js'
import { PageHeading } from '../components/Ui.jsx'

const storageKey = 'placementai_notes_read'
function readProgress() {
  try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {} } catch { return {} }
}

export default function NotesPage() {
  const { subject: id } = useParams()
  const [search, setSearch] = useState('')
  const [progress, setProgress] = useState(readProgress)
  const [open, setOpen] = useState(0)
  const [revealed, setRevealed] = useState({})
  const selected = studyNotes.find(item => item.id === id)
  useEffect(() => { setOpen(0); setRevealed({}); setSearch('') }, [id])
  function mark(key) {
    const next = { ...progress, [key]: !progress[key] }
    setProgress(next)
    try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Reading still works without storage. */ }
  }
  const countRead = item => item.chapters.filter((_, index) => progress[item.id + ':' + index]).length
  if (id && !selected) return <div className="empty-card">Subject not found. <Link className="underline" to="/notes">Browse notes</Link></div>
  if (selected) {
    const chapter = selected.chapters[open] || selected.chapters[0]
    const walkthrough = noteWalkthroughs[selected.id]?.[chapter.title]
    const key = selected.id + ':' + open
    return <div className="animate-in">
      <Link to="/notes" className="secondary-button mb-4"><ArrowLeft size={15}/> All notes</Link>
      <PageHeading eyebrow="STUDY NOTES" title={selected.title} description={selected.description}/>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link className="secondary-button" to={'/notes/community?subject=' + encodeURIComponent(selected.title)}>Community PDFs for {selected.title}</Link>
        <a className="secondary-button" href={videoResources[selected.id].url} target="_blank" rel="noopener noreferrer"><Youtube size={16}/> Learn {selected.title} on {videoResources[selected.id].name} <ExternalLink size={14}/></a>
        <a className="secondary-button" href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(selected.title + ' tutorial')} target="_blank" rel="noopener noreferrer">Search {selected.title} videos <ExternalLink size={14}/></a>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="card p-3">
          <p className="mb-3 px-2 text-xs text-zinc-500">{countRead(selected)} of {selected.chapters.length} chapters read</p>
          <nav aria-label="Chapters" className="space-y-1">{selected.chapters.map((c, index) =>
            <button key={c.title} onClick={() => { setOpen(index); setRevealed({}) }}
              className={'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ' + (open === index ? 'sidebar-active' : 'sidebar-link')}>
              <span className="w-5 shrink-0 text-xs">{index + 1}.</span><span className="flex-1">{c.title}</span>
              {progress[selected.id + ':' + index] && <Check size={15}/>}
            </button>)}</nav>
        </aside>
        <article className="card min-w-0 space-y-5 p-5 sm:p-7">
          <p className="text-xs text-zinc-500">Chapter {open + 1} of {selected.chapters.length}</p>
          <h2 className="text-2xl font-semibold">{chapter.title}</h2>
          <section><h3 className="mb-2 font-semibold">Explanation</h3><p className="leading-7">{chapter.explanation}</p></section>
          <section className="rounded-xl border border-line p-4"><h3 className="mb-2 font-semibold">Example</h3>
            <p className="whitespace-pre-wrap break-words text-sm leading-6">{chapter.example}</p></section>
          {walkthrough && <section><h3 className="mb-2 font-semibold">Step-by-step walkthrough</h3>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-6">{walkthrough.map(step => <li key={step}>{step}</li>)}</ol></section>}
          <section className="rounded-xl border border-line p-4"><h3 className="mb-2 font-semibold">Check your understanding</h3>
            <p className="text-sm">{chapter.question}</p>
            <button className="secondary-button mt-3" onClick={() => setRevealed({ ...revealed, [key]: !revealed[key] })}>{revealed[key] ? 'Hide answer' : 'Show answer'}</button>
            {revealed[key] && <p className="mt-3 text-sm leading-6">{chapter.answer}</p>}</section>
          <button className="secondary-button" onClick={() => mark(key)}><Check size={15}/> {progress[key] ? 'Mark unread' : 'Mark as read'}</button>
          {selected.reading && <p className="text-xs text-zinc-500">Further reading · <a className="underline" href={selected.reading[1]} target="_blank" rel="noreferrer">{selected.reading[0]} ↗</a></p>}
          {['dbms', 'sql'].includes(selected.id) && <p className="text-xs text-zinc-500">
            Normalization and SQL topic coverage draws on <a className="underline" href="https://opentextbc.ca/dbdesign01/" target="_blank" rel="noreferrer">Database Design – 2nd Edition</a> © 2014 Adrienne Watt and Nelson Eng, BCcampus,
            <a className="ml-1 underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.
            Summaries, examples and review questions are condensed or newly written. Download the book free from the <a className="underline" href="https://collection.bccampus.ca/" target="_blank" rel="noreferrer">B.C. Open Collection</a>.
          </p>}
          <div className="flex justify-between gap-2 border-t border-line pt-4">
            <button className="secondary-button" disabled={open === 0} onClick={() => setOpen(open - 1)}>Previous</button>
            <button className="primary-button" disabled={open === selected.chapters.length - 1} onClick={() => setOpen(open + 1)}>Next chapter <ArrowRight size={15}/></button>
          </div>
        </article>
      </div>
    </div>
  }
  const term = search.trim().toLowerCase()
  const matches = studyNotes.filter(item => [item.title, item.description, ...item.chapters.map(c => c.title)].join(' ').toLowerCase().includes(term))
  return <div className="animate-in">
    <PageHeading eyebrow="STUDY LIBRARY" title="Notes" description="Read subject notes, worked examples and review questions at your own pace."/>
    <Link className="primary-button mb-5" to="/notes/community"><BookOpen size={16}/> Community PDFs · Upload notes</Link>
    <label className="notes-search mb-5"><Search className="notes-search-icon" size={18} aria-hidden="true"/>
      <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search subjects or chapters" aria-label="Search notes"/></label>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{matches.map(item =>
      <article className="card flex flex-col p-5 transition hover:border-zinc-500" key={item.id}>
        <Link className="flex flex-1 flex-col rounded-md focus-visible:outline focus-visible:outline-2" to={'/notes/' + item.id}>
          <BookOpen size={21} className="mb-3 text-violet-400"/>
          <h2 className="font-semibold">{item.title} notes</h2>
          <p className="mt-2 text-sm text-zinc-500">{item.description}</p>
          <p className="mt-auto pt-4 text-xs text-zinc-500">{item.chapters.length} chapters · {countRead(item)} read</p>
        </Link>
        <a className="secondary-button mt-3 w-fit" href={videoResources[item.id].url} target="_blank" rel="noopener noreferrer">
          <Youtube size={15}/> {videoResources[item.id].name} <ExternalLink size={13}/>
        </a>
      </article>)}</div>
    {!matches.length && <p className="empty-card">No subjects match your search.</p>}
  </div>
}

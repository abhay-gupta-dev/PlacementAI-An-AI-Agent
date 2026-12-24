import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, CheckCircle2, ClipboardList, MessageSquareText } from 'lucide-react'
import { Link } from 'react-router-dom'
import OrbitVisual from '../components/OrbitVisual.jsx'

const tasks = [
  'Choose a target engineering role',
  'Review one data structures topic',
  'Practise a coding problem',
  'Prepare a two-minute introduction',
  'Review your resume for a target role',
]
const prompts = [
  'Given a list of integers, describe how you would find the second-largest distinct value.',
  'Explain how you would check whether a phrase is a palindrome, ignoring spaces.',
  'Given a list of words, describe how you would count the frequency of each word.',
]
const storageKey = 'placementai_guest_workspace'

function readWorkspace() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || '{}')
    return {
      completed: Array.isArray(saved.completed) ? saved.completed.filter(i => Number.isInteger(i) && i >= 0 && i < tasks.length) : [],
      notes: typeof saved.notes === 'string' ? saved.notes : '',
      promptNotes: typeof saved.promptNotes === 'object' && saved.promptNotes !== null ? saved.promptNotes : {},
      promptIndex: Number.isInteger(saved.promptIndex) && saved.promptIndex >= 0 && saved.promptIndex < prompts.length ? saved.promptIndex : 0,
    }
  } catch {
    return { completed: [], notes: '', promptNotes: {}, promptIndex: 0 }
  }
}

export default function GuestWorkspace() {
  const [workspace, setWorkspace] = useState(readWorkspace)
  const [storageAvailable, setStorageAvailable] = useState(true)
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(workspace))
      setStorageAvailable(true)
    } catch {
      setStorageAvailable(false)
    }
  }, [workspace])

  function toggleTask(index) {
    setWorkspace(current => ({
      ...current,
      completed: current.completed.includes(index) ? current.completed.filter(i => i !== index) : [...current.completed, index],
    }))
  }

  return <main className="guest-workspace">
    <div className="guest-container">
      <header className="guest-header">
        <Link to="/login" className="guest-back"><ArrowLeft size={16} /> Back to sign in</Link>
        <span className="guest-badge">Guest workspace</span>
      </header>
      <nav aria-label="Preparation navigation" className="mb-5 flex flex-wrap gap-2">
        <Link className="secondary-button" to="/resources/practice">Coding platforms</Link>
        <Link className="secondary-button" to="/study?section=aptitude">Aptitude</Link>
        <Link className="secondary-button" to="/resources/resume">Resume studio</Link>
        <Link className="secondary-button" to="/discover">Job discovery</Link>
      </nav>
      <section className="dashboard-orbit">
        <div><p className="auth-kicker"><span /> PLACEMENTAI</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Your guest workspace</h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">Start preparing without an account. Your notes and checklist stay in this browser tab session.</p>
        </div>
        <OrbitVisual />
      </section>
      {!storageAvailable && <p className="notice notice-error mb-4" role="alert">Browser storage is unavailable. Changes will last until this page is refreshed.</p>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Link to="/discover" className="card flex items-center gap-3 p-5"><BriefcaseBusiness size={21} className="text-violet-300" /><span className="flex-1"><strong className="block text-sm">Job discovery</strong><span className="text-xs text-zinc-400">Search live job boards and get preparation tips</span></span><ArrowRight size={16} /></Link>
        <Link to="/study" className="card flex items-center gap-3 p-5"><BookOpen size={21} className="text-violet-300" /><span className="flex-1"><strong className="block text-sm">Placement study library</strong><span className="text-xs text-zinc-400">28 coding challenges and 24 aptitude and CS questions</span></span><ArrowRight size={16} /></Link>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="guest-section-title"><ClipboardList size={19} /> Preparation checklist</h2>
          <p className="mt-2 text-xs text-zinc-500">{workspace.completed.length} of {tasks.length} tasks completed</p>
          <div className="mt-4 space-y-2">{tasks.map((task, index) =>
            <label key={task} className="guest-task">
              <input type="checkbox" checked={workspace.completed.includes(index)} onChange={() => toggleTask(index)} />
              <span className={workspace.completed.includes(index) ? 'line-through text-zinc-500' : ''}>{task}</span>
            </label>
          )}</div>
        </section>
        <section className="card p-5 sm:p-6">
          <h2 className="guest-section-title"><BookOpen size={19} /> Practice prompts</h2>
          <p className="mt-3 text-xs text-zinc-500">Prompt {workspace.promptIndex + 1} of {prompts.length}</p>
          <p className="mt-2 text-sm leading-relaxed text-zinc-300">{prompts[workspace.promptIndex]}</p>
          <label className="field-label mt-4">Your approach
            <textarea className="field-input mt-2 min-h-28" value={workspace.promptNotes[workspace.promptIndex] || ''} onChange={event => {
              const value = event.target.value
              setWorkspace(current => ({ ...current, promptNotes: { ...current.promptNotes, [current.promptIndex]: value } }))
            }} placeholder="Describe your solution..." />
          </label>
          <button className="secondary-button mt-3" onClick={() => setWorkspace(current => ({ ...current, promptIndex: (current.promptIndex + 1) % prompts.length }))}>Next prompt</button>
        </section>
        <section className="card p-5 sm:col-span-2 sm:p-6">
          <h2 className="guest-section-title"><MessageSquareText size={19} /> Study notes</h2>
          <label className="field-label mt-4">Your notes
            <textarea className="field-input mt-2 min-h-32" value={workspace.notes} onChange={event => {
              const notes = event.target.value
              setWorkspace(current => ({ ...current, notes }))
            }} placeholder="Write your study goals or interview notes..." />
          </label>
          <p className="mt-3 flex items-center gap-2 text-xs text-zinc-500"><CheckCircle2 size={14} /> {storageAvailable ? 'Saved in this tab session' : 'Changes are held in memory'}</p>
        </section>
      </div>
    </div>
  </main>
}

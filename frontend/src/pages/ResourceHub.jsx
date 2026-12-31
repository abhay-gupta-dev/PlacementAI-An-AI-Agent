import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import DiscoveryHeader from '../components/DiscoveryHeader.jsx'
import CodingCatalog from '../components/CodingCatalog.jsx'

const platforms = [
  { name: 'LeetCode', description: 'Practice algorithms, data structures and interview problems.', url: 'https://leetcode.com/problemset/' },
  { name: 'GeeksforGeeks', description: 'Explore DSA practice problems and topic tutorials.', url: 'https://www.geeksforgeeks.org/explore' },
  { name: 'Codeforces', description: 'Browse competitive programming problems by rating and topic.', url: 'https://codeforces.com/problemset' },
  { name: 'CodeChef', description: 'Explore practice problems and competitive programming challenges.', url: 'https://www.codechef.com/practice' },
]
const checks = [
  'Include a clear target role and contact details.',
  'Use specific achievements and measurable results where available.',
  'Match relevant skills to the job description truthfully.',
  'Check spelling, dates and formatting.',
  'Keep headings and text easy to read.',
]

export default function ResourceHub() {
  const { section } = useParams()
  const [mode, setMode] = useState('check')
  const [checked, setChecked] = useState([])
  const [resume, setResume] = useState({ name: '', contact: '', summary: '', skills: '', education: '', experience: '', projects: '' })
  const fields = [['name', 'Full name'], ['contact', 'Contact and portfolio links'], ['summary', 'Professional summary'], ['skills', 'Skills'], ['education', 'Education'], ['experience', 'Experience'], ['projects', 'Projects']]
  return <div className="guest-workspace"><div className="guest-container">
    <div className="print-hide"><DiscoveryHeader /></div>
    {section === 'practice' ? <div className="print-hide">
      <section className="dashboard-orbit"><div><p className="auth-kicker"><span /> PLACEMENT PREPARATION</p><h1 className="mt-2 text-3xl font-semibold">Coding practice</h1><p className="mt-3 text-sm text-zinc-400">Choose a practice platform or work through PlacementAI challenges.</p></div></section>
      <div className="grid gap-4 sm:grid-cols-2">{platforms.map(p => <article className="card p-5" key={p.name}>
        <h2 className="text-xl font-semibold">{p.name}</h2><p className="mt-2 text-sm text-zinc-400">{p.description}</p>
        <a className="secondary-button mt-4" href={p.url} target="_blank" rel="noreferrer">Open {p.name} library ↗</a>
      </article>)}
      <article className="card p-5"><h2 className="text-xl font-semibold">Coding workspace</h2><p className="mt-2 text-sm text-zinc-400">Browse questions, solve them on coding platforms, and mark them completed.</p><Link className="primary-button mt-4" to="/practice">Start coding practice</Link></article>
      <article className="card p-5"><h2 className="text-xl font-semibold">Aptitude preparation</h2><p className="mt-2 text-sm text-zinc-400">Practice quantitative, reasoning and verbal questions.</p><Link className="secondary-button mt-4" to="/aptitude">Open aptitude practice</Link></article>
      </div>
      <CodingCatalog />
    </div> : section === 'resume' ? <>
      <section className="dashboard-orbit print-hide"><div><p className="auth-kicker"><span /> RESUME STUDIO</p><h1 className="mt-2 text-3xl font-semibold">Build and review your resume</h1><p className="mt-3 text-sm text-zinc-400">Create a printable resume or review it against a checklist.</p></div></section>
      <div className="print-hide mb-5 flex flex-wrap gap-2">
        <a className="primary-button" href="https://www.overleaf.com/" target="_blank" rel="noreferrer">Open Overleaf ↗</a>
        <a className="secondary-button" href="https://www.youtube.com/@JeffSu" target="_blank" rel="noreferrer">Watch resume tips on Jeff Su’s YouTube channel ↗</a>
      </div>
      <div className="print-hide mb-5 flex flex-wrap gap-2">
        <button className={mode === 'check' ? 'primary-button' : 'secondary-button'} onClick={() => setMode('check')}>Resume checker</button>
        <button className={mode === 'build' ? 'primary-button' : 'secondary-button'} onClick={() => setMode('build')}>Resume builder</button>
      </div>
      <div className={mode === 'check' ? 'print-hide card p-5' : 'hidden'}>
        <h2 className="text-xl font-semibold">Resume review checklist</h2>
        <p className="mt-2 text-sm text-zinc-400">{checked.length} of {checks.length} checks completed.</p>
        <div className="mt-4 space-y-2">{checks.map((c, i) => <label key={c} className="guest-task"><input type="checkbox" checked={checked.includes(i)} onChange={() => setChecked(old => old.includes(i) ? old.filter(n => n !== i) : [...old, i])} />{c}</label>)}</div>
        <p className="mt-5 text-sm text-zinc-400">For AI feedback on a PDF against a target role, open the account resume analyzer.</p>
        <Link className="secondary-button mt-3" to="/resume">Open AI resume analyzer</Link>
        <Link className="secondary-button mt-3" to="/resume/ats">Open ATS-style checker</Link>
      </div>
      <div className={mode === 'build' ? 'grid gap-5 lg:grid-cols-2' : 'hidden'}>
        <section className="print-hide card p-5"><h2 className="text-xl font-semibold">Resume details</h2>
          <p className="mt-2 text-xs text-zinc-400">Your draft stays in memory while this page is open. Print or save as PDF before leaving.</p>
          <div className="mt-4 space-y-3">{fields.map(([key, label]) => <label key={key} className="field-label">{label}
            {['name', 'contact'].includes(key) ? <input className="field-input mt-1" value={resume[key]} onChange={e => setResume({ ...resume, [key]: e.target.value })} /> :
              <textarea className="field-input mt-1 min-h-20" value={resume[key]} onChange={e => setResume({ ...resume, [key]: e.target.value })} />}
          </label>)}</div>
          <button className="primary-button mt-4" onClick={() => window.print()}>Print / Save PDF</button>
        </section>
        <section className="resume-print card h-fit p-6"><h2 className="text-2xl font-semibold">{resume.name || 'Your name'}</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{resume.contact}</p>
          {fields.slice(2).filter(([key]) => resume[key].trim()).map(([key, label]) => <div className="mt-5" key={key}><h3 className="font-semibold">{label}</h3><p className="mt-1 whitespace-pre-wrap text-sm">{resume[key]}</p></div>)}
        </section>
      </div>
      <style>{`@media print {
        body, .guest-workspace, .guest-container { background: white !important; color: black !important; }
        .print-hide { display: none !important; }
        .resume-print { display: block !important; color: black !important; background: white !important; border: 0 !important; box-shadow: none !important; }
      }`}</style>
    </> : <p>Resource not found.</p>}
  </div></div>
}


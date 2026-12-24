import { useEffect, useState } from 'react'
import { CalendarDays, CheckCircle2, Circle, LoaderCircle, Sparkles } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, PageHeading } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function RoadmapPage() {
  const { user } = useAuth()
  const [role, setRole] = useState(user?.target_role || 'Software Engineer')
  const [weeks, setWeeks] = useState(8)
  const [hours, setHours] = useState(8)
  const [roadmap, setRoadmap] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savingTask, setSavingTask] = useState(null)

  useEffect(() => {
    api.get('/roadmap/latest').then(({ data }) => {
      if (data) {
        setRoadmap(data)
        setRole(data.target_role)
        setWeeks(data.plan_weeks)
        setHours(data.hours_per_week)
      }
    }).catch(e => setError(e.response?.data?.detail || 'Could not load saved roadmap.'))
      .finally(() => setLoading(false))
  }, [])

  async function generate(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/roadmap/generate', {
        target_role: role, weeks: Number(weeks), hours_per_week: Number(hours),
      })
      setRoadmap(data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not generate a roadmap. Check AI provider configuration.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleTask(weekIndex, taskIndex) {
    const key = `${weekIndex}:${taskIndex}`
    const completed = !(roadmap.completed_tasks || []).includes(key)
    setSavingTask(key)
    setError('')
    try {
      const { data } = await api.patch(`/roadmap/${roadmap.id}/tasks`, {
        week_index: weekIndex, task_index: taskIndex, completed,
      })
      setRoadmap(current => ({ ...current, completed_tasks: data.completed_tasks }))
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not save task completion.')
    } finally {
      setSavingTask(null)
    }
  }

  const completed = new Set(roadmap?.completed_tasks || [])
  const planWeeks = Array.isArray(roadmap?.weeks) ? roadmap.weeks : []
  const taskCount = planWeeks.reduce((count, item) => count + (Array.isArray(item.tasks) ? item.tasks.length : 0), 0)

  return <div className="animate-in">
    <PageHeading eyebrow="YOUR GAME PLAN" title="A focused path to placement" description="Generate a practical learning plan based on your target role, current skills, and time." />
    <ErrorNotice error={error} />
    <div className="grid gap-5 xl:grid-cols-[.65fr_1.35fr]">
      <form onSubmit={generate} className="card h-fit space-y-4 p-5">
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-lime-300/10 text-lime-300"><CalendarDays size={18} /></div>
        <label className="field-label">Target role<input required minLength={2} className="field-input mt-1" value={role} onChange={e => setRole(e.target.value)} maxLength={160} /></label>
        <label className="field-label">Plan length<select className="field-input mt-1" value={weeks} onChange={e => setWeeks(e.target.value)}>{[...new Set([4, 6, 8, 12, 16, 24, Number(weeks)])].sort((a,b) => a-b).map(x => <option key={x} value={x}>{x} weeks</option>)}</select></label>
        <label className="field-label">Study time per week<select className="field-input mt-1" value={hours} onChange={e => setHours(e.target.value)}>{[...new Set([3, 5, 8, 10, 12, 15, 20, 30, Number(hours)])].sort((a,b) => a-b).map(x => <option key={x} value={x}>{x} hours</option>)}</select></label>
        <button disabled={busy || loading || savingTask !== null} className="primary-button w-full justify-center">{busy ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}Generate my plan</button>
        <p className="text-[10px] leading-relaxed text-zinc-500">Your latest plan and task completions are saved to your account. Generating a new plan makes it the current plan.</p>
      </form>
      <div className="card min-h-[380px] p-5 sm:p-6">
        {loading ? <div className="grid min-h-[330px] place-items-center text-xs text-zinc-500">Loading your plan…</div> : !roadmap ?
          <div className="grid min-h-[330px] place-items-center text-center"><div><Sparkles size={24} className="mx-auto text-lime-300" /><h2 className="mt-4 text-sm font-semibold">Your week-by-week plan</h2><p className="mt-2 text-xs text-zinc-500">Generate a plan to see focused learning, DSA, job search, and interview milestones.</p></div></div> :
          <>
            <h2 className="text-base font-semibold">Your preparation roadmap</h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-500">{roadmap.summary}</p>
            <div className="mt-4 text-xs text-zinc-400">{completed.size} of {taskCount} tasks completed</div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-label="Roadmap completion" aria-valuenow={completed.size} aria-valuemin={0} aria-valuemax={taskCount || 1}>
              <div className="h-full rounded-full bg-lime-400" style={{ width: `${taskCount ? completed.size / taskCount * 100 : 0}%` }} />
            </div>
            <div className="mt-5 space-y-3">{planWeeks.map((item, weekIndex) =>
              <article key={weekIndex} className="rounded-xl border border-line bg-black/10 p-4">
                <div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-lime-300/10 text-[10px] font-semibold text-lime-300">{item.week}</span>
                  <div><p className="text-xs font-semibold">Week {item.week}: {item.focus}</p><p className="mt-0.5 text-[10px] text-zinc-500">Outcome: {item.outcome}</p></div>
                </div>
                <ul className="mt-3 space-y-2">{(Array.isArray(item.tasks) ? item.tasks : []).map((task, taskIndex) => {
                  const key = `${weekIndex}:${taskIndex}`
                  const done = completed.has(key)
                  return <li key={taskIndex}><button type="button" aria-pressed={done} disabled={savingTask !== null || busy} onClick={() => toggleTask(weekIndex, taskIndex)} className="flex items-start gap-2 text-left text-xs leading-relaxed text-zinc-400 hover:text-zinc-100">
                    {done ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-lime-300" /> : <Circle size={14} className="mt-0.5 shrink-0 text-zinc-600" />}
                    <span className={done ? 'line-through' : ''}>{task}</span>
                  </button></li>
                })}</ul>
              </article>)}</div>
          </>}
      </div>
    </div>
  </div>
}

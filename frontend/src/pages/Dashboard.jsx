import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, BriefcaseBusiness, Code2, FileUser, MessagesSquare } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../services/api.js'
import MetricCard from '../components/MetricCard.jsx'
import { EmptyState, ErrorNotice, Loading, Panel, PageHeading } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import OrbitVisual from '../components/OrbitVisual.jsx'
import CommunityNotesWidget from '../components/CommunityNotesWidget.jsx'
import PracticeHistorySummary from '../components/PracticeHistorySummary.jsx'

function WeeklyActivityChart({ days }) {
  const max = Math.max(1, ...days.map(day => day.count || 0))
  return <div className="flex h-full items-end gap-2 sm:gap-4" role="img" aria-label="Completed preparation activities by day for the last seven days">
    {days.map((day, index) => <div key={`${day.day}-${index}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
      <span className="text-[10px] tabular-nums text-zinc-500">{day.count || 0}</span>
      <div className="flex h-[72%] w-full items-end overflow-hidden rounded-t-md bg-white/[.025]">
        <div title={`${day.count || 0} activities`} className="w-full rounded-t-md bg-gradient-to-t from-lime-500/75 to-lime-300 transition-all duration-500" style={{ height: `${Math.max(4, ((day.count || 0) / max) * 100)}%` }} />
      </div>
      <span className="text-[10px] text-zinc-600">{day.day}</span>
    </div>)}
  </div>
}

export default function Dashboard() {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.get('/dashboard/summary').then(({ data }) => setSummary(data)).catch(e => setError(e.response?.data?.detail || 'Could not load your preparation summary.')).finally(() => setLoading(false)) }, [])
  const metrics = summary?.metrics || {}
  return <div className="animate-in">
    <PageHeading eyebrow="YOUR PLACEMENT WORKSPACE" title={`Welcome back, ${user?.name?.split(' ')[0] || 'there'}.`} description={`${summary?.user?.target_role || 'Choose a target role'} · ${summary?.user?.preferred_location || 'Choose a location'} · Find your next opportunity and make steady progress toward it.`} />
    <ErrorNotice error={error} />
    <PracticeHistorySummary />
    <section className="dashboard-orbit">
      <div><p className="text-[10px] font-semibold tracking-[.18em] text-violet-300">PLACEMENTAI STUDIO</p><h2 className="mt-2 text-xl font-semibold tracking-tight">Your preparation, in motion.</h2><p className="mt-2 text-xs leading-relaxed text-zinc-400">Explore your next practice session, interview, or opportunity below.</p></div>
      <OrbitVisual />
    </section>
    {loading ? <Loading label="Loading your real activity…" /> : <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={BriefcaseBusiness} label="Jobs in your pipeline" value={metrics.jobs_saved || 0} detail={`${metrics.jobs_applied || 0} applied`} color="blue" />
        <MetricCard icon={Code2} label="DSA problems completed" value={metrics.dsa_solved || 0} detail="Tracked practice" color="violet" />
        <MetricCard icon={MessagesSquare} label="Mock interviews" value={metrics.interviews_completed || 0} detail={metrics.average_interview_score ? `Avg ${metrics.average_interview_score}/10` : 'No score yet'} color="lime" />
        <MetricCard icon={FileUser} label="Latest resume score" value={metrics.latest_resume_score ?? '—'} detail={metrics.latest_resume_score == null ? 'Analyze a resume first' : 'AI estimate · /100'} color="orange" />
      </section>
      <section className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Your last 7 days" description="Completed preparation activities">
          <div className="h-[220px]">{summary?.weekly_activity?.some(item => item.count > 0) ? <WeeklyActivityChart days={summary.weekly_activity} /> : <EmptyState title="Your activity will show up here" description="Complete a practice problem or mock interview to start building your history." />}</div>
        </Panel>
        <Panel title="Quick start" description="Pick up the preparation task you need today">
          <div className="space-y-2">{[
            { to: '/discover', icon: BriefcaseBusiness, title: 'Discover engineering jobs', desc: 'Search multiple live job boards', color: 'text-sky-300 bg-sky-400/10' },
            { to: '/study', icon: BookOpen, title: 'Placement study library', desc: 'Practise aptitude, CS and coding questions', color: 'text-violet-300 bg-violet-400/10' },
            { to: '/resume', icon: FileUser, title: 'Review your resume', desc: 'Get feedback for a target role', color: 'text-violet-300 bg-violet-400/10' },
            { to: '/interview', icon: MessagesSquare, title: 'Start a mock interview', desc: 'Practise with role-specific questions', color: 'text-lime-300 bg-lime-400/10' },
            { to: '/practice', icon: Code2, title: 'Practice coding', desc: 'Solve placement questions in five languages', color: 'text-orange-300 bg-orange-400/10' },
          ].map(({ to, icon: Icon, title, desc, color }) => <Link key={to} to={to} className="quick-start-link group"><span className={`flex h-9 w-9 items-center justify-center rounded-lg ${color}`}><Icon size={17} /></span><span className="min-w-0 flex-1"><span className="quick-start-title">{title}</span><span className="quick-start-description">{desc}</span></span><ArrowRight size={15} className="quick-start-arrow" /></Link>)}</div>
        </Panel>
      </section>
      <section className="mt-5"><Panel title="Recent progress" description="Your recorded preparation activity">{summary?.recent_activities?.length ? <div className="divide-y divide-line">{summary.recent_activities.map((item, index) => <div key={`${item.title}-${index}`} className="flex items-center justify-between gap-4 py-3"><div><p className="text-xs font-medium text-zinc-300">{item.title}</p><p className="mt-1 text-[10px] capitalize text-zinc-600">{item.type}</p></div><time className="shrink-0 text-[10px] text-zinc-600">{new Date(item.completed_at).toLocaleDateString()}</time></div>)}</div> : <EmptyState title="Nothing logged yet" description="Your completed DSA problems and interviews will appear here." />}</Panel></section>
      <CommunityNotesWidget />
    </>}
  </div>
}

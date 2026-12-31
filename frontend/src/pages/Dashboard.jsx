import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, BriefcaseBusiness, Code2, FileUser, MessagesSquare } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../services/api.js'
import MetricCard from '../components/MetricCard.jsx'
import { EmptyState, ErrorNotice, Loading, Panel } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import CommunityNotesWidget from '../components/CommunityNotesWidget.jsx'
import PracticeHistorySummary from '../components/PracticeHistorySummary.jsx'
import ActivityHeatmap from '../components/ActivityHeatmap.jsx'
import DashboardHero from '../components/DashboardHero.jsx'
import { usePracticeHistory } from '../services/usePracticeHistory.js'

export default function Dashboard() {
  const { user } = useAuth()
  const { records: externalCompletions } = usePracticeHistory()
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.get('/dashboard/summary').then(({ data }) => setSummary(data)).catch(e => setError(e.response?.data?.detail || 'Could not load your preparation summary.')).finally(() => setLoading(false)) }, [])
  const metrics = summary?.metrics || {}
  const completedDsaCount = (metrics.dsa_solved || 0) + externalCompletions.length
  return <div className="animate-in">
    <DashboardHero name={user?.name?.split(' ')[0]} role={summary?.user?.target_role} location={summary?.user?.preferred_location} />
    <ErrorNotice error={error} />
    <PracticeHistorySummary />
    <ActivityHeatmap />
    {loading ? <Loading label="Loading your real activity…" /> : <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={BriefcaseBusiness} label="Jobs in your pipeline" value={metrics.jobs_saved || 0} detail={`${metrics.jobs_applied || 0} applied`} color="blue" />
        <MetricCard icon={Code2} label="DSA problems completed" value={completedDsaCount} detail="PlacementAI + platform marks" color="violet" />
        <MetricCard icon={MessagesSquare} label="Mock interviews" value={metrics.interviews_completed || 0} detail={metrics.average_interview_score ? `Avg ${metrics.average_interview_score}/10` : 'No score yet'} color="lime" />
        <MetricCard icon={FileUser} label="Latest resume score" value={metrics.latest_resume_score ?? '—'} detail={metrics.latest_resume_score == null ? 'Analyze a resume first' : 'AI estimate · /100'} color="orange" />
      </section>
      <section className="mt-5">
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

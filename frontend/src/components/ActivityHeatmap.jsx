import { useEffect, useState } from 'react'
import { CalendarDays, Flame, RefreshCw } from 'lucide-react'
import api from '../services/api.js'
import { recordVisit } from '../services/visits.js'
import { useAuth } from '../context/AuthContext.jsx'
import './activity-heatmap.css'

const format = (date, options) => new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'))
const labels = { present: 'Visited', absent: 'No visit', untracked: 'Before tracking', future: 'Upcoming' }

function MonthGrid({ days, selected, onSelect }) {
  const first = days[0].date
  const offset = (new Date(first + 'T12:00:00Z').getUTCDay() + 6) % 7
  const count = days.filter(day => day.state === 'present').length
  return <section className="calendar-month">
    <div className="calendar-month-heading"><h3>{format(first, { month: 'long' })}</h3><span>{count} visited</span></div>
    <div className="calendar-month-grid">
      {Array.from({ length: offset }, (_, i) => <span key={'empty-' + i} aria-hidden="true" />)}
      {days.map(day => <button type="button" key={day.date} disabled={day.state === 'future'}
        className={'attendance-cell ' + day.state + (selected === day.date ? ' selected' : '')}
        title={format(day.date, { dateStyle: 'medium' }) + ' · ' + labels[day.state]}
        aria-label={format(day.date, { dateStyle: 'medium' }) + ': ' + labels[day.state]}
        onClick={() => onSelect(day.date)} />)}
    </div>
  </section>
}

export default function ActivityHeatmap() {
  const { user } = useAuth()
  const [year, setYear] = useState(null)
  const [calendar, setCalendar] = useState(null)
  const [summary, setSummary] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!user?.id) return
    let active = true
    setError(''); setLoading(true)
    async function load() {
      try {
        await recordVisit(user.id)
        const params = { timezone_offset_minutes: new Date().getTimezoneOffset() }
        const [calendarResult, summaryResult] = await Promise.all([
          api.get('/dashboard/attendance/calendar', { params: { ...params, ...(year ? { year } : {}) } }),
          api.get('/dashboard/attendance', { params }),
        ])
        if (active) {
          setCalendar(calendarResult.data); setSummary(summaryResult.data)
          setSelected(calendarResult.data.year === Number(summaryResult.data.today.slice(0, 4)) ? summaryResult.data.today : null)
        }
      } catch {
        if (active) setError('Could not load visit history. Check that the backend is running and migrations are applied.')
      } finally { if (active) setLoading(false) }
    }
    load()
    return () => { active = false }
  }, [user?.id, year, attempt])
  const months = Array.from({ length: 12 }, () => [])
  calendar?.days.forEach(day => months[Number(day.date.slice(5, 7)) - 1].push(day))
  const chosen = calendar?.days.find(day => day.date === selected)
  const weeklyCount = summary?.last_seven.filter(day => day.state === 'present').length || 0
  return <section className="card attendance-card" aria-label="Workspace visit activity">
    <div className="attendance-header"><div>
      <p className="attendance-kicker"><CalendarDays size={15}/> WORKSPACE ACTIVITY</p>
      <h2>Visit calendar</h2><p className="attendance-description">Daily workspace visits, organized by month.</p>
    </div><div className="attendance-controls">
      {summary && <span className="attendance-streak"><Flame size={17}/> {summary.current_streak} day streak</span>}
      {calendar && <label className="calendar-year">Year
        <select value={year || calendar.year} onChange={event => setYear(Number(event.target.value))}>
          {calendar.years.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>}
    </div></div>
    {error ? <div className="attendance-error" role="alert">{error} <button onClick={() => setAttempt(n => n + 1)}><RefreshCw size={14}/> Retry</button></div>
      : loading ? <p className="attendance-description" role="status">Loading visit history…</p> : calendar && <>
      <div className="calendar-year-heading"><h3>{calendar.year}</h3><span>{calendar.year_days} days visited</span></div>
      <div className="calendar-months">
        {months.map((days, index) => days.length > 0 && <MonthGrid key={index} days={days} selected={selected} onSelect={setSelected}/>)}
      </div>
      <div className="attendance-legend"><div>
        {Object.entries(labels).map(([state, label]) => <span key={state}><i className={'attendance-cell ' + state}/>{label}</span>)}
      </div></div>
      {chosen && <p className="attendance-selection" aria-live="polite">{format(chosen.date, { dateStyle: 'full' })} · {labels[chosen.state]}</p>}
      <div className="attendance-week"><div className="attendance-week-title"><h3>Last 7 days</h3><span>{weeklyCount}/7 days visited</span></div>
        <div className="attendance-week-grid">{summary.last_seven.map(day => <div key={day.date} className={'attendance-day ' + day.state}>
          <span>{day.date === summary.today ? 'Today' : format(day.date, { weekday: 'short' })}</span>
          <strong>{format(day.date, { day: 'numeric' })}</strong><small>{labels[day.state]}</small>
        </div>)}</div>
      </div>
    </>}
  </section>
}

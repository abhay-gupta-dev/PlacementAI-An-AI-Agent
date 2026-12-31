import { useEffect, useState } from 'react'
import { CalendarDays, Flame, RefreshCw } from 'lucide-react'
import api from '../services/api.js'
import { recordVisit } from '../services/visits.js'
import { useAuth } from '../context/AuthContext.jsx'
import './activity-heatmap.css'

const format = (date, options) => new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'))
const labels = { present: 'Visited', absent: 'No visit', untracked: 'Before tracking', future: 'Upcoming' }

function YearGrid({ days, selected, onSelect }) {
  if (!days.length) return null
  const offset = (new Date(days[0].date + 'T12:00:00Z').getUTCDay() + 6) % 7
  const months = days.map((day, index) => ({ ...day, index })).filter(day => day.date.endsWith('-01'))
  const weeks = Math.ceil((offset + days.length) / 7)
  const monthWeeks = new Set(months.slice(1).map(month => Math.floor((offset + month.index) / 7)))
  const weeksData = Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, row) => days[week * 7 + row - offset] || null))
  return <div className="heatmap-scroll" tabIndex={0} aria-label="Scrollable yearly visit calendar">
    <div className="heatmap-content">
      <div className="heatmap-months" style={{ width: 'calc(' + weeks + ' * (var(--heat-cell) + var(--heat-gap)) + 11 * var(--month-gap))' }}>
        {months.map((month, index) => <span key={month.date} style={{ left: 'calc(' + Math.floor((offset + month.index) / 7) + ' * (var(--heat-cell) + var(--heat-gap)) + ' + index + ' * var(--month-gap))' }}>
          {format(month.date, { month: 'short' })}</span>)}
      </div>
      <div className="heatmap-body">
        <div className="heatmap-weekdays" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span></div>
        <div className="heatmap-grid">
          {weeksData.map((week, index) => <div className={'heatmap-week' + (monthWeeks.has(index) ? ' month-start' : '')} key={index}>
          {week.map((day, row) => day ? <button type="button" key={day.date} disabled={day.state === 'future'}
            className={'attendance-cell ' + day.state + (selected === day.date ? ' selected' : '')}
            title={format(day.date, { dateStyle: 'medium' }) + ' · ' + labels[day.state]}
            aria-label={format(day.date, { dateStyle: 'medium' }) + ': ' + labels[day.state]}
            onClick={() => onSelect(day.date)} /> : <span key={'blank-' + row} aria-hidden="true" />)}
          </div>)}
        </div>
      </div>
    </div>
  </div>
}

export default function ActivityHeatmap() {
  const { user } = useAuth()
  const [year, setYear] = useState(null)
  const [calendar, setCalendar] = useState(null)
  const [summary, setSummary] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [visitWarning, setVisitWarning] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!user?.id) return
    let active = true
    setError(''); setVisitWarning(''); setLoading(true)
    async function load() {
      try {
        try {
          await recordVisit(user.id)
        } catch {
          if (active) setVisitWarning('Today’s visit could not be recorded yet.')
        }
        const params = { timezone_offset_minutes: new Date().getTimezoneOffset() }
        const [calendarResult, summaryResult] = await Promise.all([
          api.get('/dashboard/attendance/calendar', { timeout: 45000, params: { ...params, ...(year ? { year } : {}) } }),
          api.get('/dashboard/attendance', { timeout: 45000, params }),
        ])
        if (active) {
          setCalendar(calendarResult.data); setSummary(summaryResult.data)
          setSelected(calendarResult.data.year === Number(summaryResult.data.today.slice(0, 4)) ? summaryResult.data.today : null)
        }
      } catch (err) {
        if (active) setError(err.response?.status === 401
          ? 'Your session expired. Sign in again to view attendance.'
          : 'Could not load visit history. Please retry.')
      } finally { if (active) setLoading(false) }
    }
    load()
    return () => { active = false }
  }, [user?.id, year, attempt])
  const chosen = calendar?.days.find(day => day.date === selected)
  const weeklyCount = summary?.last_seven.filter(day => day.state === 'present').length || 0
  return <section className="card attendance-card" aria-label="Workspace visit activity">
    <div className="attendance-header"><div>
      <h2><CalendarDays size={17}/> Attendance</h2>
      <p className="attendance-description">Daily workspace visits</p>
    </div><div className="attendance-controls">
      {summary && <span className="attendance-streak"><Flame size={17}/> {summary.current_streak} day streak</span>}
      {calendar && <label className="calendar-year">Year
        <select value={year || calendar.year} onChange={event => setYear(Number(event.target.value))}>
          {calendar.years.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>}
    </div></div>
    {visitWarning && !error && <div className="attendance-error" role="status">{visitWarning} <button onClick={() => setAttempt(n => n + 1)}><RefreshCw size={14}/> Retry</button></div>}
    {error ? <div className="attendance-error" role="alert">{error} <button onClick={() => setAttempt(n => n + 1)}><RefreshCw size={14}/> Retry</button></div>
      : loading ? <p className="attendance-description" role="status">Loading visit history…</p> : calendar && <>
      <div className="calendar-year-heading"><h3>{calendar.year}</h3><span>{calendar.year_days} days visited</span></div>
      <YearGrid days={calendar.days} selected={selected} onSelect={setSelected}/>
      <div className="attendance-legend"><div>
        {Object.entries(labels).map(([state, label]) => <span key={state}><i className={'attendance-cell ' + state}/>{label}</span>)}
      </div></div>
      {chosen && <p className="attendance-selection" aria-live="polite">{format(chosen.date, { dateStyle: 'full' })} · {labels[chosen.state]}</p>}
      <p className="heatmap-week-summary">Last 7 days · {weeklyCount}/7 days visited</p>
    </>}
  </section>
}

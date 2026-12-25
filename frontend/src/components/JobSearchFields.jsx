import { useState } from 'react'

const roles = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Data Scientist', 'Machine Learning Engineer', 'Product Manager', 'Business Analyst', 'Graduate Engineer', 'Intern']
const locations = ['India', 'Bengaluru', 'Hyderabad', 'Pune', 'Mumbai', 'Delhi', 'Chennai', 'Noida', 'Gurugram', 'United States', 'United Kingdom', 'Germany', 'Singapore', 'Canada']
const types = [['', 'Any job type'], ['full_time', 'Full time'], ['part_time', 'Part time'], ['internship', 'Internship'], ['contract', 'Contract']]
const modes = [['', 'Any work mode'], ['remote', 'Remote'], ['hybrid', 'Hybrid'], ['onsite', 'On-site']]
const levels = [['', 'Any experience'], ['entry', 'Entry level'], ['mid', 'Mid level'], ['senior', 'Senior']]

function SearchChoice({ label, value, options, empty, onChange }) {
  const [custom, setCustom] = useState(() => Boolean(value && !options.includes(value)))
  return <label className="field-label">{label}
    <select className="field-input mt-1" value={custom ? '__custom' : value || ''} onChange={event => {
      const next = event.target.value
      setCustom(next === '__custom')
      onChange(next === '__custom' ? '' : next)
    }}>
      <option value="">{empty}</option>
      {options.map(option => <option key={option} value={option}>{option}</option>)}
      <option value="__custom">Enter another value…</option>
    </select>
    {custom && <input className="field-input mt-2" aria-label={'Custom ' + label} value={value} maxLength={100}
      onChange={event => onChange(event.target.value)} placeholder={'Enter ' + label.toLowerCase()}/>}
  </label>
}

export default function JobSearchFields({ value, onChange }) {
  return <>
    <SearchChoice label="Role or skill" value={value.q} options={roles} empty="All roles" onChange={v => onChange('q', v)}/>
    <SearchChoice label="Location" value={value.location} options={locations} empty="Any location" onChange={v => onChange('location', v)}/>
    {[['Job type', 'job_type', types], ['Work mode', 'work_mode', modes], ['Experience', 'experience', levels]].map(([label, key, options]) =>
      <label className="field-label" key={key}>{label}<select className="field-input mt-1" value={value[key] || ''} onChange={e => onChange(key, e.target.value)}>
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select></label>)}
  </>
}

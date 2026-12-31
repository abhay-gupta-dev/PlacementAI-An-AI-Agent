import { useEffect, useRef, useState } from 'react'
import { ExternalLink, ImagePlus, Plus, Save, Trash2, UserRound } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice, Loading, PageHeading } from '../components/Ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const defaults = { name: '', preferred_location: 'India', target_role: 'Software Engineer', coding_level: 'beginner',
  experience_level: 'student', preferred_job_types: ['full_time', 'internship'], graduation_year: '', skills: '', profile_links: [], profile_photo: null }
const jobTypes = [['full_time', 'Full time'], ['internship', 'Internship'], ['contract', 'Contract']]
const platforms = ['GitHub', 'LinkedIn', 'LeetCode', 'GeeksforGeeks', 'Codeforces', 'CodeChef', 'HackerRank', 'Other']

export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const [form, setForm] = useState(defaults)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const photoInput = useRef(null)
  function toForm(data) {
    return { ...defaults, ...data, graduation_year: data.graduation_year || '', skills: (data.skills || []).join(', '),
      profile_links: data.profile_links || [] }
  }
  function change(key, value) { setForm(current => ({ ...current, [key]: value })) }
  async function savePhoto(photo) {
    setPhotoBusy(true); setError(''); setMessage(photo ? 'Saving photo…' : 'Removing photo…')
    try {
      const { data } = await api.put('/profile/photo', { profile_photo: photo })
      change('profile_photo', data.profile_photo)
      await refreshUser()
      setMessage(photo ? 'Profile photo saved.' : 'Profile photo removed.')
    } catch (err) {
      setMessage('')
      setError(typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Could not save your photo. Please try again.')
    } finally { setPhotoBusy(false) }
  }
  function selectPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Choose a JPG, PNG or WebP image.'); return }
    if (file.size > 1_000_000) { setError('Profile photos must be 1 MB or smaller.'); return }
    const reader = new FileReader()
    reader.onload = () => { void savePhoto(String(reader.result)) }
    reader.onerror = () => setError('Could not read that image. Please try another file.')
    reader.readAsDataURL(file)
  }
  useEffect(() => {
    api.get('/profile/me').then(({ data }) => setForm(toForm(data)))
      .catch(() => setError('Could not load your profile.')).finally(() => setLoading(false))
  }, [])
  async function save(e) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const payload = { ...form, graduation_year: form.graduation_year ? Number(form.graduation_year) : null,
        skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
        profile_links: form.profile_links.filter(link => link.url.trim()).map(link => ({ label: link.label.trim(), url: link.url.trim() })) }
      const { data } = await api.put('/profile/me', payload)
      setForm(toForm(data)); await refreshUser(); setMessage('Profile saved.')
    } catch (err) { setError(typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Could not save your profile. Check the profile URLs.') }
    finally { setBusy(false) }
  }
  function changeLink(index, key, value) {
    change('profile_links', form.profile_links.map((link, i) => i === index ? { ...link, [key]: value } : link))
  }
  function toggleJobType(value) {
    change('preferred_job_types', form.preferred_job_types.includes(value)
      ? form.preferred_job_types.filter(item => item !== value) : [...form.preferred_job_types, value])
  }
  return <div className="animate-in">
    <PageHeading eyebrow="YOUR ACCOUNT" title="Profile & preferences" description={'Personalize your workspace for ' + (user?.email || 'your account') + '.'}/>
    <ErrorNotice error={error}/>
    {loading ? <Loading label="Loading profile…"/> : <form onSubmit={save} className="card max-w-3xl space-y-4 p-5 sm:p-6">
      <section className="flex flex-wrap items-center gap-4 border-b border-line pb-4">
        {form.profile_photo ? <img src={form.profile_photo} alt="Profile" className="h-20 w-20 rounded-full border border-line object-cover" /> :
          <div className="grid h-20 w-20 place-items-center rounded-full border border-line bg-panel text-zinc-400"><UserRound size={30}/></div>}
        <div className="min-w-0 flex-1"><h2 className="font-semibold">Profile photo</h2><p className="mt-1 text-xs text-zinc-500">JPG, PNG or WebP · up to 1 MB. Photo changes save immediately.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="secondary-button" disabled={photoBusy} onClick={() => photoInput.current?.click()}><ImagePlus size={15}/> {photoBusy ? 'Saving photo…' : 'Upload photo'}</button>
            {form.profile_photo && <button type="button" className="secondary-button" disabled={photoBusy} onClick={() => { void savePhoto(null) }}><Trash2 size={15}/> Remove photo</button>}
            <input ref={photoInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={photoBusy}/>
          </div>
        </div>
      </section>
      <label className="field-label">Name<input className="field-input mt-1" required minLength={2} maxLength={120} value={form.name} onChange={e => change('name', e.target.value)}/></label>
      <label className="field-label">Preferred job location<input className="field-input mt-1" required maxLength={160} value={form.preferred_location} onChange={e => change('preferred_location', e.target.value)}/></label>
      <label className="field-label">Target role<input className="field-input mt-1" required maxLength={160} value={form.target_role} onChange={e => change('target_role', e.target.value)}/></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field-label">Coding level<select className="field-input mt-1" value={form.coding_level} onChange={e => change('coding_level', e.target.value)}>
          {['beginner', 'intermediate', 'advanced'].map(v => <option key={v}>{v}</option>)}</select></label>
        <label className="field-label">Experience stage<select className="field-input mt-1" value={form.experience_level} onChange={e => change('experience_level', e.target.value)}>
          {['student', 'internship', 'fresher', 'early_career'].map(v => <option key={v}>{v}</option>)}</select></label>
      </div>
      <fieldset><legend className="field-label">Job types</legend><div className="mt-2 flex flex-wrap gap-3">{jobTypes.map(([value, label]) =>
        <label className="flex items-center gap-2 text-sm" key={value}><input type="checkbox" checked={form.preferred_job_types.includes(value)} onChange={() => toggleJobType(value)}/>{label}</label>)}</div></fieldset>
      <label className="field-label">Graduation year<input className="field-input mt-1" type="number" min="2020" max="2040" value={form.graduation_year} onChange={e => change('graduation_year', e.target.value)}/></label>
      <label className="field-label">Skills, comma separated<input className="field-input mt-1" maxLength={2000} value={form.skills} onChange={e => change('skills', e.target.value)}/></label>
      <section className="space-y-3 border-t border-line pt-4">
        <h2 className="font-semibold">Professional and coding profiles</h2>
        <p className="text-xs text-zinc-500">Add your public profile URLs for GitHub, LinkedIn, LeetCode, GFG and other platforms.</p>
        <datalist id="profile-platforms">{platforms.map(p => <option key={p} value={p}/>)}</datalist>
        {form.profile_links.map((link, index) => <div key={index} className="grid items-end gap-2 sm:grid-cols-[150px_1fr_auto_auto]">
          <label className="field-label">Platform<input className="field-input mt-1" required maxLength={60} list="profile-platforms" value={link.label} onChange={e => changeLink(index, 'label', e.target.value)}/></label>
          <label className="field-label">Profile URL<input type="url" className="field-input mt-1" required value={link.url} placeholder="https://..." onChange={e => changeLink(index, 'url', e.target.value)}/></label>
          {/^https?:\/\//i.test(link.url) && <a className="secondary-button" href={link.url} target="_blank" rel="noreferrer" aria-label="Open profile"><ExternalLink size={15}/></a>}
          <button type="button" className="secondary-button" aria-label="Remove profile link" onClick={() => change('profile_links', form.profile_links.filter((_, i) => i !== index))}><Trash2 size={15}/></button>
        </div>)}
        <button type="button" className="secondary-button" disabled={form.profile_links.length >= 30}
          onClick={() => change('profile_links', [...form.profile_links, { label: '', url: '' }])}><Plus size={15}/> Add profile link</button>
      </section>
      {message && <p className="notice notice-success">{message}</p>}
      <button className="primary-button" disabled={busy || photoBusy || !form.preferred_job_types.length}><Save size={15}/> {busy ? 'Saving…' : 'Save profile'}</button>
    </form>}
  </div>
}

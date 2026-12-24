import { useEffect, useRef, useState } from 'react'
import { Download, Trash2, Video, Square } from 'lucide-react'
import api from '../services/api.js'

export default function InterviewVideoRecorder({ sessionId, active }) {
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState([])
  const [pending, setPending] = useState(null)
  const [player, setPlayer] = useState('')
  const recorder = useRef(null)
  const stream = useRef(null)
  const preview = useRef(null)
  const playerUrl = useRef('')
  const alive = useRef(true)
  const activeRef = useRef(active)
  activeRef.current = active

  async function refresh() {
    try {
      const { data } = await api.get(`/interview/sessions/${sessionId}/recordings`)
      if (alive.current) setSaved(data)
    } catch { if (alive.current) setError('Could not load saved videos.') }
  }

  async function save(blob) {
    if (alive.current) { setBusy(true); setError('') }
    const body = new FormData()
    body.append('file', blob, blob.type.includes('mp4') ? 'interview.mp4' : 'interview.webm')
    try {
      await api.post(`/interview/sessions/${sessionId}/recordings`, body, { timeout: 120000 })
      if (alive.current) { setPending(null); await refresh() }
    } catch (err) {
      if (alive.current) {
        setPending(blob)
        setError(err.response?.data?.detail || 'Video could not be saved. Retry or download the local copy.')
      }
    } finally { if (alive.current) setBusy(false) }
  }

  function stop() {
    if (recorder.current?.state === 'recording') recorder.current.stop()
    stream.current?.getTracks().forEach(track => track.stop())
    stream.current = null
    if (alive.current) setRecording(false)
  }

  useEffect(() => {
    alive.current = true
    refresh()
    return () => {
      alive.current = false
      if (recorder.current?.state === 'recording') recorder.current.stop()
      stream.current?.getTracks().forEach(track => track.stop())
      if (playerUrl.current) URL.revokeObjectURL(playerUrl.current)
    }
  }, [sessionId])
  useEffect(() => { if (!active) stop() }, [active])
  useEffect(() => {
    if (preview.current) preview.current.srcObject = stream.current
  }, [recording])

  async function start() {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Video recording requires a supported browser on HTTPS or localhost.')
      return
    }
    setBusy(true)
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      if (!alive.current || !activeRef.current) { mediaStream.getTracks().forEach(t => t.stop()); return }
      stream.current = mediaStream
      const type = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
        .find(value => MediaRecorder.isTypeSupported(value))
      const media = type ? new MediaRecorder(mediaStream, { mimeType: type }) : new MediaRecorder(mediaStream)
      const chunks = []
      let size = 0
      media.ondataavailable = event => {
        if (!event.data.size) return
        chunks.push(event.data)
        size += event.data.size
        if (size >= 45 * 1024 * 1024 && media.state === 'recording') media.stop()
      }
      media.onstop = () => {
        mediaStream.getTracks().forEach(t => t.stop())
        stream.current = null
        if (alive.current) setRecording(false)
        if (chunks.length) save(new Blob(chunks, { type: media.mimeType || chunks[0].type }))
      }
      recorder.current = media
      media.start(1000)
      setRecording(true)
    } catch {
      stream.current?.getTracks().forEach(t => t.stop())
      setError('Camera or microphone access was denied or is unavailable.')
    } finally { if (alive.current) setBusy(false) }
  }

  async function play(id) {
    setError('')
    try {
      const { data } = await api.get(`/interview/sessions/${sessionId}/recordings/${id}`, { responseType: 'blob' })
      if (playerUrl.current) URL.revokeObjectURL(playerUrl.current)
      playerUrl.current = URL.createObjectURL(data)
      setPlayer(playerUrl.current)
    } catch { setError('Could not load the video.') }
  }
  async function remove(id) {
    if (!window.confirm('Delete this saved video permanently?')) return
    try {
      await api.delete(`/interview/sessions/${sessionId}/recordings/${id}`)
      if (playerUrl.current) URL.revokeObjectURL(playerUrl.current)
      playerUrl.current = ''
      setPlayer('')
      await refresh()
    } catch { setError('Could not delete the video.') }
  }

  return <section className="my-5 rounded-xl border border-line p-4" aria-label="Interview video recordings">
    <h3 className="text-sm font-semibold">Interview video</h3>
    <p className="mt-1 text-xs text-zinc-400">Record your camera and microphone. Videos are saved to this interview when recording stops, up to 50 MB.</p>
    <div className="mt-3 flex flex-wrap gap-2">
      {active && (recording
        ? <button type="button" className="secondary-button" onClick={stop}><Square size={15} /> Stop and save video</button>
        : <button type="button" className="secondary-button" disabled={busy} onClick={start}><Video size={15} /> Record and save video</button>)}
      {busy && <span className="text-xs text-zinc-400" role="status">Preparing or saving video…</span>}
    </div>
    {recording && <><p className="mt-2 text-xs text-rose-300" role="status">Recording camera and microphone…</p><video ref={preview} autoPlay muted playsInline className="mt-3 w-full max-w-sm rounded-lg" /></>}
    {error && <p className="notice notice-error mt-3" role="alert">{error}</p>}
    {pending && <div className="mt-2 flex gap-2">
      <button type="button" className="secondary-button" onClick={() => save(pending)}>Retry saving</button>
      <button type="button" className="secondary-button" onClick={() => {
        const link = document.createElement('a')
        const localUrl = URL.createObjectURL(pending)
        link.href = localUrl
        link.download = pending.type.includes('mp4') ? 'interview.mp4' : 'interview.webm'
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(localUrl), 1000)
      }}>Download local copy</button>
    </div>}
    {saved.length > 0 && <div className="mt-4 space-y-2">
      <p className="text-xs font-semibold">Saved videos</p>
      {saved.map(row => <div key={row.id} className="flex flex-wrap items-center gap-2">
        <button type="button" className="secondary-button" onClick={() => play(row.id)}>Play {new Date(row.created_at).toLocaleString()}</button>
        <button type="button" className="secondary-button" onClick={() => remove(row.id)}><Trash2 size={14} /> Delete</button>
      </div>)}
    </div>}
    {player && <div className="mt-3"><video src={player} controls className="w-full max-w-lg rounded-lg" />
      <a className="secondary-button mt-2" href={player} download="interview-video"><Download size={14} /> Download video</a></div>}
  </section>
}

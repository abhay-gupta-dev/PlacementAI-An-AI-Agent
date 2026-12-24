import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Upload } from 'lucide-react'
import api from '../services/api.js'

export default function AssistantAudioInput({ onText }) {
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const recorder = useRef(null)
  const stream = useRef(null)
  const alive = useRef(true)
  const callback = useRef(onText)
  callback.current = onText

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      if (recorder.current?.state === 'recording') recorder.current.stop()
      stream.current?.getTracks().forEach(t => t.stop())
    }
  }, [])

  async function transcribe(file) {
    if (file.size > 25 * 1024 * 1024) { setError('Audio must be 25 MB or smaller.'); return }
    setBusy(true); setError('')
    const body = new FormData()
    body.append('file', file, file.name || 'question.webm')
    try {
      const { data } = await api.post('/assistant/transcribe', body, { timeout: 90000 })
      if (alive.current) callback.current(data.text)
    } catch (err) { if (alive.current) setError(err.response?.data?.detail || 'Could not transcribe audio.') }
    finally { if (alive.current) setBusy(false) }
  }

  async function start() {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Microphone recording requires a supported browser on HTTPS or localhost.')
      return
    }
    setBusy(true)
    try {
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!alive.current) { audio.getTracks().forEach(t => t.stop()); return }
      stream.current = audio
      const media = new MediaRecorder(audio)
      const chunks = []
      media.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
      media.onstop = () => {
        audio.getTracks().forEach(t => t.stop())
        if (!alive.current || !chunks.length) return
        const type = media.mimeType || chunks[0].type || 'audio/webm'
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'
        transcribe(new File(chunks, `question.${ext}`, { type }))
      }
      recorder.current = media
      media.start()
      setRecording(true)
    } catch {
      stream.current?.getTracks().forEach(t => t.stop())
      setError('Microphone access was denied or is unavailable.')
    } finally { if (alive.current) setBusy(false) }
  }
  function stop() {
    if (recorder.current?.state === 'recording') recorder.current.stop()
    setRecording(false)
  }
  return <div>
    <div className="flex flex-wrap gap-2">
      {recording ? <button type="button" className="secondary-button" onClick={stop}><Square size={14} /> Stop and transcribe</button> :
        <button type="button" className="secondary-button" disabled={busy} onClick={start}><Mic size={14} /> Record question</button>}
      <label className="secondary-button cursor-pointer"><Upload size={14} /> Upload audio
        <input className="sr-only" type="file" accept="audio/*,.m4a,.webm,.mp3,.wav" disabled={busy || recording}
          onChange={e => { const file = e.target.files?.[0]; if (file) transcribe(file); e.target.value = '' }} />
      </label>
    </div>
    <p className="mt-2 text-xs text-zinc-500">Stopping a recording or choosing an audio file sends it to Groq for transcription.</p>
    {busy && <p className="mt-2 text-xs text-zinc-400">Processing audio…</p>}
    {error && <p className="notice notice-error mt-2">{error}</p>}
  </div>
}

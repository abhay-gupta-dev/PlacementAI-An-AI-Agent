import { useEffect, useRef, useState } from 'react'
import { Download, Mic, MicOff, Play, Square, Volume2 } from 'lucide-react'

export default function VoiceInterviewControls({ question, active, onTranscript }) {
  const [speak, setSpeak] = useState(true)
  const [listening, setListening] = useState(false)
  const [recording, setRecording] = useState(false)
  const [requesting, setRequesting] = useState(false)
  const [recordingUrl, setRecordingUrl] = useState('')
  const [extension, setExtension] = useState('webm')
  const [message, setMessage] = useState('')
  const [interim, setInterim] = useState('')
  const recorder = useRef(null)
  const stream = useRef(null)
  const recognition = useRef(null)
  const url = useRef('')
  const alive = useRef(true)
  const activeRef = useRef(active)
  activeRef.current = active
  const transcriptCallback = useRef(onTranscript)
  transcriptCallback.current = onTranscript

  function speakQuestion() {
    if (!question || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(question)
    utterance.lang = 'en-IN'
    utterance.rate = 0.9
    utterance.pitch = 1
    window.speechSynthesis.speak(utterance)
  }

  useEffect(() => {
    if (active && speak && question) speakQuestion()
    return () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel() }
  }, [question, active, speak])

  function stopListening() {
    recognition.current?.stop()
    setListening(false)
    setInterim('')
  }

  function stopRecording() {
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop()
    stream.current?.getTracks().forEach(track => track.stop())
    stream.current = null
    setRecording(false)
  }

  useEffect(() => {
    if (!active) {
      stopListening()
      stopRecording()
    }
  }, [active])

  useEffect(() => {
    recognition.current?.abort()
    recognition.current = null
    setListening(false)
    setInterim('')
  }, [question])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      recognition.current?.abort()
      if (recorder.current?.state === 'recording') recorder.current.stop()
      stream.current?.getTracks().forEach(track => track.stop())
      if (url.current) URL.revokeObjectURL(url.current)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  async function startRecording() {
    setMessage('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setMessage('Audio recording is unavailable in this browser. Use a supported browser on HTTPS or localhost.')
      return
    }
    setRequesting(true)
    try {
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!alive.current || !activeRef.current) {
        audio.getTracks().forEach(track => track.stop())
        return
      }
      stream.current = audio
      const media = new MediaRecorder(audio)
      const chunks = []
      media.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
      media.onstop = () => {
        audio.getTracks().forEach(track => track.stop())
        if (!chunks.length || !alive.current) return
        if (url.current) URL.revokeObjectURL(url.current)
        const type = media.mimeType || chunks[0].type || 'audio/webm'
        url.current = URL.createObjectURL(new Blob(chunks, { type }))
        setExtension(type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm')
        setRecordingUrl(url.current)
      }
      recorder.current = media
      media.start()
      setRecording(true)
    } catch {
      stream.current?.getTracks().forEach(track => track.stop())
      stream.current = null
      setMessage('Microphone access was denied or the microphone is unavailable.')
    } finally { if (alive.current) setRequesting(false) }
  }

  function startListening() {
    setMessage('')
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setMessage('Speech-to-text is unavailable in this browser. You can still type your answer or record audio.')
      return
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    const speech = new Recognition()
    speech.lang = 'en-IN'
    speech.continuous = true
    speech.interimResults = true
    speech.onresult = event => {
      let partial = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) transcriptCallback.current(event.results[i][0].transcript)
        else partial += event.results[i][0].transcript
      }
      setInterim(partial)
    }
    speech.onerror = () => setMessage('Speech recognition stopped. Check microphone permission or type your answer.')
    speech.onend = () => { setListening(false); setInterim('') }
    recognition.current = speech
    try { speech.start(); setListening(true) }
    catch { setMessage('Could not start speech recognition. Try again.') }
  }

  return <section className="my-5 rounded-xl border border-line bg-black/20 p-4" aria-label="Voice interview controls">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-sm font-semibold">Voice interview</h3>
      <label className="flex items-center gap-2 text-xs text-zinc-400">
        <input type="checkbox" checked={speak} onChange={e => setSpeak(e.target.checked)} /> Read questions aloud
      </label>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      {active && question && <button type="button" className="secondary-button" onClick={speakQuestion}><Volume2 size={15} /> Replay question</button>}
      {active && (listening ?
        <button type="button" className="secondary-button" onClick={stopListening}><MicOff size={15} /> Stop dictation</button> :
        <button type="button" className="secondary-button" onClick={startListening}><Mic size={15} /> Dictate answer</button>)}
      {active && (recording ?
        <button type="button" className="secondary-button" onClick={stopRecording}><Square size={15} /> Stop recording</button> :
        <button type="button" className="secondary-button" disabled={requesting} onClick={startRecording}><Play size={15} /> {requesting ? 'Requesting microphone…' : 'Record microphone'}</button>)}
    </div>
    {recording && <p className="mt-2 text-xs text-rose-300" role="status">Recording microphone audio…</p>}
    {interim && <p className="mt-2 text-xs text-zinc-400">{interim}</p>}
    {message && <p className="notice notice-error mt-3" role="alert">{message}</p>}
    {recordingUrl && <div className="mt-3 space-y-2">
      <audio controls src={recordingUrl} className="w-full" />
      <a className="secondary-button" href={recordingUrl} download={`mock-interview.${extension}`}><Download size={15} /> Download recording</a>
    </div>}
    <p className="mt-3 text-xs text-zinc-500">Recordings stay in this tab until downloaded. Microphone recording may not capture the interviewer’s synthesized voice. Browser dictation may use your browser’s speech service.</p>
  </section>
}

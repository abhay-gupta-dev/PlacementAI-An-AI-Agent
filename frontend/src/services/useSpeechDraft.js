import { useEffect, useRef, useState } from 'react'

export function useSpeechDraft(draft, setDraft) {
  const recognition = useRef(null)
  const currentDraft = useRef(draft)
  const [listening, setListening] = useState(false)
  const [speechError, setSpeechError] = useState('')
  currentDraft.current = draft
  function stop() {
    recognition.current?.abort()
    recognition.current = null
    setListening(false)
  }
  function start() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setSpeechError('Live dictation is unavailable in this browser. Use Chrome or Edge, or record audio below.')
      return false
    }
    setSpeechError('')
    const session = new SpeechRecognition()
    const base = currentDraft.current.trimEnd()
    session.lang = navigator.language || 'en-US'
    session.continuous = true
    session.interimResults = true
    session.onresult = event => {
      let words = ''
      for (let i = 0; i < event.results.length; i++) words += event.results[i][0].transcript.trim() + ' '
      setDraft([base, words.trim()].filter(Boolean).join(' ').slice(0, 8000))
    }
    session.onerror = event => {
      if (event.error !== 'aborted') setSpeechError('Microphone unavailable or permission denied. Check browser microphone permissions.')
    }
    session.onend = () => {
      if (recognition.current === session) recognition.current = null
      setListening(false)
    }
    try {
      recognition.current = session
      session.start()
      setListening(true)
      return true
    } catch {
      recognition.current = null
      setSpeechError('Could not start dictation. Please try again.')
      return false
    }
  }
  useEffect(() => () => { recognition.current?.abort() }, [])
  return { listening, speechError, start, stop }
}

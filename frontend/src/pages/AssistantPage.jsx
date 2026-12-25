import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AudioLines, Menu, MessageSquarePlus, Mic, Plus, Send, Square, Trash2, Volume2, VolumeX, X } from 'lucide-react'
import api from '../services/api.js'
import { ErrorNotice } from '../components/Ui.jsx'
import AssistantAudioInput from '../components/AssistantAudioInput.jsx'
import { MessageText, ToolResults } from '../components/AgentResponse.jsx'
import AssistantPracticeTool from '../components/AssistantPracticeTool.jsx'
import { useSpeechDraft } from '../services/useSpeechDraft.js'
import PlacementLogo from '../components/PlacementLogo.jsx'

export default function AssistantPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [documents, setDocuments] = useState([])
  const [selected, setSelected] = useState(() => location.state?.attachedDocument ? [location.state.attachedDocument.id] : [])
  const [history, setHistory] = useState([])
  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState(() => location.state?.initialDraft || '')
  const [busy, setBusy] = useState(false)
  const [confirmActions, setConfirmActions] = useState(false)
  const sending = useRef(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [readReplies, setReadReplies] = useState(false)
  const [practiceOpen, setPracticeOpen] = useState(false)
  const [availableTools, setAvailableTools] = useState([])
  const [enabledTools, setEnabledTools] = useState([])
  const bottom = useRef(null)
  const input = useRef(null)
  const attachmentInput = useRef(null)
  const speech = useSpeechDraft(draft, setDraft)

  function close() { navigate(location.state?.returnTo || '/', { replace: true }) }
  async function loadHistory() { setHistory((await api.get('/assistant/conversations')).data) }
  async function loadDocuments() { setDocuments((await api.get('/assistant/documents')).data) }
  useEffect(() => {
    Promise.all([loadHistory(), loadDocuments()]).catch(() => setError('Could not load the assistant workspace.'))
    api.get('/assistant/tools').then(({ data }) => {
      setAvailableTools(data); setEnabledTools(data.map(tool => tool.name))
    }).catch(() => {})
    return () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel() }
  }, [])
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, busy])
  useEffect(() => {
    function escape(event) {
      if (event.key !== 'Escape') return
      if (libraryOpen) setLibraryOpen(false)
      else if (practiceOpen) setPracticeOpen(false)
      else if (voiceOpen) setVoiceOpen(false)
      else close()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [libraryOpen, practiceOpen, voiceOpen, location.state])

  function fresh() {
    speech.stop(); setSelected([])
    setConfirmActions(false); setConversation(null); setMessages([]); setDraft(''); setError(''); setLibraryOpen(false)
    input.current?.focus()
  }
  async function open(id) {
    speech.stop(); setSelected([])
    setError('')
    try {
      const { data } = await api.get('/assistant/conversations/' + id)
      setConversation(id); setMessages(data.messages); setDraft(''); setLibraryOpen(false)
    } catch { setError('Could not open the conversation.') }
  }
  async function upload(files) {
    if (!files?.length) return
    setUploading(true); setError('')
    try {
      for (const file of Array.from(files)) {
        if (file.size > 10 * 1024 * 1024) { setError(file.name + ' exceeds the 10 MB limit.'); continue }
        const body = new FormData()
        body.append('file', file)
        const { data } = await api.post('/assistant/documents', body, { timeout: 90000 })
        setDocuments(current => [data, ...current.filter(doc => doc.id !== data.id)])
        setSelected(current => [...current, data.id])
      }
      await loadDocuments()
    } catch (err) { setError(err.response?.data?.detail || 'Could not upload the document.') }
    finally { setUploading(false) }
  }
  async function removeDocument(id) {
    if (!window.confirm('Delete this document from your library?')) return
    try {
      await api.delete('/assistant/documents/' + id)
      setSelected(current => current.filter(value => value !== id))
      await loadDocuments()
    } catch { setError('Could not delete the document.') }
  }
  async function removeConversation(id) {
    if (!window.confirm('Delete this conversation permanently?')) return
    try {
      await api.delete('/assistant/conversations/' + id)
      if (conversation === id) fresh()
      await loadHistory()
    } catch { setError('Could not delete the conversation.') }
  }
  async function send(event) {
    event?.preventDefault()
    const question = draft.trim() || (selected.length ? 'Review the attached document and summarize the key points.' : '')
    if (!question || sending.current || uploading) return
    speech.stop()
    const attachmentNames = documents.filter(doc => selected.includes(doc.id)).map(doc => doc.name)
    sending.current = true
    setBusy(true); setError('')
    try {
      let id = conversation
      if (!id) {
        const { data } = await api.post('/assistant/conversations', { title: question.slice(0, 160) })
        id = data.id
        setConversation(id)
      }
      const { data } = await api.post('/assistant/conversations/' + id + '/messages', { message: question, document_ids: selected, enabled_tools: enabledTools, confirm_actions: confirmActions }, { timeout: 360000 })
      setMessages(current => [...current, { role: 'user', content: question, attachments: attachmentNames }, data.message])
      if (readReplies) speak(data.message.content)
      setDraft('')
      setSelected([])
      setConfirmActions(false)
      loadHistory().catch(() => {})
    } catch (err) { setError(err.response?.data?.detail || 'The assistant could not answer. Try again.') }
    finally { sending.current = false; setBusy(false); input.current?.focus() }
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) { setError('Speech playback is unavailable in this browser.'); return }
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text.replace(/```[\s\S]*?```/g, 'Code example.')))
  }

  return <div className="assistant-screen">
    {libraryOpen && <button className="assistant-scrim" aria-label="Close chat history" onClick={() => setLibraryOpen(false)} />}
    <aside className={'assistant-library ' + (libraryOpen ? 'is-open' : '')}>
      <div className="assistant-library-head"><strong>Workspace</strong><button className="assistant-icon assistant-mobile-close" onClick={() => setLibraryOpen(false)} aria-label="Close history"><X size={19}/></button></div>
      <button className="assistant-new" disabled={busy} onClick={fresh}><MessageSquarePlus size={17}/> New chat</button>
      <div className="assistant-library-scroll">
        <p className="assistant-label">Chats</p>
        {history.map(item => <div key={item.id} className={'assistant-history ' + (conversation === item.id ? 'selected' : '')}>
          <button disabled={busy} onClick={() => open(item.id)}>{item.title}</button>
          <button disabled={busy} onClick={() => removeConversation(item.id)} aria-label="Delete chat"><Trash2 size={14}/></button>
        </div>)}
        <p className="assistant-label">Documents</p>
        <p className="assistant-hint">Select a saved document, or use + in the message box to upload one.</p>
        {documents.map(doc => <div key={doc.id} className="assistant-history">
          <label><input type="checkbox" checked={selected.includes(doc.id)} onChange={e => setSelected(current => e.target.checked ? [...current, doc.id] : current.filter(id => id !== doc.id))}/> <span>{doc.name}</span></label>
          <button onClick={() => removeDocument(doc.id)} aria-label={'Delete ' + doc.name}><Trash2 size={14}/></button>
        </div>)}
        <p className="assistant-label">Placement tools</p>
        {availableTools.map(tool => <label key={tool.name} className="mb-2 flex items-start gap-2 text-xs">
          <input type="checkbox" checked={enabledTools.includes(tool.name)} onChange={e => setEnabledTools(current =>
            e.target.checked ? [...current, tool.name] : current.filter(name => name !== tool.name))}/>
          <span>{tool.description}</span>
        </label>)}
        <button className="assistant-new" onClick={() => { setPracticeOpen(!practiceOpen); setLibraryOpen(false) }}>Practice submission</button>
      </div>
    </aside>
    <main className="assistant-main">
      <header className="assistant-top">
        <button className="assistant-icon assistant-mobile-menu" onClick={() => setLibraryOpen(true)} aria-label="Open chat history"><Menu size={20}/></button>
        <div className="assistant-title"><span className="assistant-mark"><PlacementLogo className="assistant-placement-logo" /></span><div><strong>PlacementAI Assistant</strong><small>Career and coding workspace</small></div></div>
        <button className="assistant-icon" onClick={() => { setReadReplies(!readReplies); if (readReplies && 'speechSynthesis' in window) window.speechSynthesis.cancel() }} aria-label={readReplies ? 'Turn off spoken replies' : 'Turn on spoken replies'} aria-pressed={readReplies} title="Read replies aloud">{readReplies ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>
        <button className="assistant-icon" onClick={close} aria-label="Close assistant" title="Close assistant"><X size={21}/></button>
      </header>
      <div className="assistant-transcript">
        <div className="assistant-column">
          <ErrorNotice error={error}/>
          {!messages.length && <div className="assistant-welcome">
            <span className="assistant-mark"><PlacementLogo className="assistant-placement-logo" /></span>
            <h1>What can I help you with?</h1>
            <p>Ask about placements, coding, interviews, resumes or finding jobs.</p>
            <div className="assistant-suggestions">{['Explain dynamic programming with an example', 'Help me prepare for a software interview', 'Review my resume for a job description', 'Create a placement preparation plan'].map(q =>
              <button key={q} onClick={() => { setDraft(q); input.current?.focus() }}>{q}</button>)}</div>
          </div>}
          <div aria-live="polite">{messages.map((message, index) => <article key={index} className={'assistant-message ' + message.role}>
            <div className="assistant-message-head"><strong>{message.role === 'user' ? 'You' : 'PlacementAI'}</strong>
              {message.role === 'assistant' && <button className="assistant-icon" onClick={() => speak(message.content)} aria-label="Read answer aloud"><Volume2 size={17}/></button>}</div>
            <MessageText text={message.content}/>
            {message.attachments?.map((name, i) => <span className="composer-attachment" key={i}>{name}</span>)}
            <ToolResults tools={message.tools || {}} activity={message.tool_activity || []} onPrepare={text => { setDraft(text); setConfirmActions(false); input.current?.focus() }}/>
            {message.sources?.length > 0 && <p className="assistant-hint">Sources · {message.sources.map(s => s.name).join(' · ')}</p>}
          </article>)}
          {busy && <p className="assistant-hint" role="status">PlacementAI is thinking…</p>}</div>
          <div ref={bottom}/>
        </div>
      </div>
      <div className="assistant-compose-wrap"><div className="assistant-column">
        {practiceOpen && <div className="assistant-tool-panel"><button className="secondary-button mb-2" onClick={() => setPracticeOpen(false)}>Close practice tool</button>
          <AssistantPracticeTool onExplain={({ slug, language, code, result }) => {
            const errors = result.results?.filter(r => !r.hidden && r.stderr).map(r => r.stderr).join('\n') || ''
            setDraft(('Explain this practice result and suggest improvements. Question: ' + slug + ', language: ' + language + ', verdict: ' + result.verdict + ', visible errors: ' + errors + '\nCode:\n' + code).slice(0, 8000))
            setPracticeOpen(false); input.current?.focus()
          }}/></div>}
        {voiceOpen && <div className="assistant-voice"><AssistantAudioInput onText={text => { setDraft(current => (current + ' ' + text).trim().slice(0, 8000)); setVoiceOpen(false); input.current?.focus() }}/></div>}
        <label className="mb-2 flex items-center gap-2 text-xs text-zinc-500"><input type="checkbox" checked={confirmActions} onChange={e => setConfirmActions(e.target.checked)}/> Allow requested actions that save changes for this message</label>
        {speech.speechError && <p className="notice notice-error mb-2" role="alert">{speech.speechError}</p>}
        {selected.length > 0 && <div className="composer-attachments">{documents.filter(doc => selected.includes(doc.id)).map(doc =>
          <span className="composer-attachment" key={doc.id}>{doc.name}<button type="button" aria-label={'Remove ' + doc.name}
            onClick={() => setSelected(current => current.filter(id => id !== doc.id))}><X size={14}/></button></span>)}</div>}
        <form className="assistant-compose" onSubmit={send}>
          <input ref={attachmentInput} className="sr-only" type="file" multiple accept=".pdf,.docx,.txt,.md,.csv,.json"
            onChange={e => { upload(e.target.files); e.target.value = '' }} />
          <button type="button" className="assistant-icon" disabled={uploading || busy} onClick={() => attachmentInput.current?.click()}
            aria-label="Attach documents or resume" title="Attach documents or resume"><Plus size={21}/></button>
          <textarea ref={input} rows={1} value={draft} maxLength={8000} placeholder="Ask anything about your career…" aria-label="Message"
            readOnly={speech.listening}
            onChange={e => setDraft(e.target.value)} onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() }
            }}/>
          <button type="button" className="assistant-icon" onClick={() => { if (speech.listening) speech.stop(); else if (!speech.start()) setVoiceOpen(true) }}
            aria-label={speech.listening ? 'Stop dictation' : 'Start live dictation'} title={speech.listening ? 'Stop dictation' : 'Live dictation'}>{speech.listening ? <Square size={17}/> : <Mic size={20}/>}</button>
          <button type="button" className="assistant-icon" onClick={() => setVoiceOpen(!voiceOpen)} aria-label="Audio recording options" aria-expanded={voiceOpen}><AudioLines size={18}/></button>
          <button className="assistant-send" disabled={busy || uploading || (!draft.trim() && !selected.length)} aria-label="Send message"><Send size={18}/></button>
        </form>
        <p className="assistant-hint">{uploading ? 'Uploading document…' : speech.listening ? 'Listening… Your words appear in the message box.' : 'Enter to send · Shift + Enter for a new line'}</p>
      </div></div>
    </main>
  </div>
}

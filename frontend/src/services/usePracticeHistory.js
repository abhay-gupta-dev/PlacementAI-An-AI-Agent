import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

const changed = 'placementai-practice-history-changed'

function readHistory(key) {
  if (!key) return []
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value.filter(item => item && typeof item.slug === 'string' && typeof item.completedAt === 'string') : []
  } catch { return [] }
}

export function usePracticeHistory() {
  const { user } = useAuth()
  const key = user?.id != null ? 'placementai_external_practice:' + user.id : null
  const [snapshot, setSnapshot] = useState({ key, records: readHistory(key) })
  useEffect(() => {
    const refresh = () => setSnapshot({ key, records: readHistory(key) })
    refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener(changed, refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener(changed, refresh)
    }
  }, [key])

  function update(slug, platform, complete) {
    if (!key) return false
    const records = readHistory(key).filter(item => item.slug !== slug)
    if (complete) records.unshift({ slug, platform, completedAt: new Date().toISOString() })
    try {
      localStorage.setItem(key, JSON.stringify(records))
      setSnapshot({ key, records })
      window.dispatchEvent(new Event(changed))
      return true
    } catch { return false }
  }
  return { records: snapshot.key === key ? snapshot.records : [], update }
}

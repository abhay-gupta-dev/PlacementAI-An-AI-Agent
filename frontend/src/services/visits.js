import api from './api.js'

const recorded = new Map()

export function recordVisit(userId) {
  const now = new Date()
  const key = `${userId}:${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`
  if (!recorded.has(key)) {
    const request = api.post('/dashboard/visit', { timezone_offset_minutes: now.getTimezoneOffset() }, { timeout: 45000 })
      .catch(error => { recorded.delete(key); throw error })
    recorded.set(key, request)
  }
  return recorded.get(key)
}

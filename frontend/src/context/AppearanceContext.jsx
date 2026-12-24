import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'

const AppearanceContext = createContext(null)

function readTheme() {
  try { return localStorage.getItem('placementai_theme') || 'dark' } catch { return 'dark' }
}

export function AppearanceProvider({ children }) {
  const [theme, setTheme] = useState(() => readTheme() === 'light' ? 'light' : 'dark')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('placementai_sidebar_collapsed') === 'true' } catch { return false }
  })
  useEffect(() => {
    try { localStorage.setItem('placementai_sidebar_collapsed', String(sidebarCollapsed)) } catch {}
  }, [sidebarCollapsed])
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    try { localStorage.setItem('placementai_theme', theme) } catch {}
  }, [theme])
  useEffect(() => {
    function sync(event) {
      if (event.key === 'placementai_theme') setTheme(event.newValue === 'light' ? 'light' : 'dark')
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  return <AppearanceContext.Provider value={{ theme, setTheme, sidebarCollapsed, setSidebarCollapsed }}>{children}</AppearanceContext.Provider>
}

export function useAppearance() { return useContext(AppearanceContext) }

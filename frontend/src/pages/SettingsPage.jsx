import { Moon, PanelLeft, Sun } from 'lucide-react'
import { useAppearance } from '../context/AppearanceContext.jsx'
import { PageHeading } from '../components/Ui.jsx'

export default function SettingsPage() {
  const { theme, setTheme, sidebarCollapsed, setSidebarCollapsed } = useAppearance()
  return <div className="animate-in">
    <PageHeading eyebrow="WORKSPACE SETTINGS" title="Appearance" description="Choose how your workspace looks." />
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Color theme</h2>
      <div className="mt-4 flex flex-wrap gap-3" role="group" aria-label="Color theme">
        {[['light', 'Light mode', Sun], ['dark', 'Dark mode', Moon]].map(([value, label, Icon]) =>
          <button key={value} type="button" aria-pressed={theme === value} className={theme === value ? 'primary-button' : 'secondary-button'} onClick={() => setTheme(value)}>
            <Icon size={16} />{label}
          </button>)}
      </div>
      <p className="mt-3 text-xs text-zinc-400">Your choice is saved in this browser.</p>
    </section>
    <section className="card mt-5 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><PanelLeft size={18} /> Sidebar</h2>
      <label className="mt-4 flex items-center gap-3 text-sm">
        <input type="checkbox" checked={!sidebarCollapsed} onChange={e => setSidebarCollapsed(!e.target.checked)} />
        Show sidebar on desktop
      </label>
      <p className="mt-3 text-xs text-zinc-400">Use the menu button in the workspace header to show or hide navigation at any time.</p>
    </section>
  </div>
}

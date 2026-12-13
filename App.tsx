import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Keyboard, Settings, User } from 'lucide-react'
import Today from './pages/Today'
import Menu, { type MenuItem } from './components/Menu'
import ScrollArea from './components/ScrollArea'
import FocusBar from './components/FocusBar'
import Toast, { type ToastData } from './components/Toast'
import SettingsDialog from './components/SettingsDialog'
import ShortcutsDialog from './components/ShortcutsDialog'
import Sidebar from './components/Sidebar'
import { NAV, type PageId } from './nav'
import { useSettings } from './settings'
import { useUi } from './ui'
import { exportBackup, readBackup, restore, snapshot } from './backup'

const SPRING = { type: 'spring' as const, stiffness: 500, damping: 40 }

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-7 place-items-center rounded-soft bg-brand-600 text-xs font-bold text-white">
        K
      </span>
      <span className="text-base font-semibold tracking-tight">Kotidia</span>
    </div>
  )
}

/** Formes nettes, statiques : le flou ne s'applique que derrière les panneaux en verre dépoli. */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(oklch(0.8 0 0) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="absolute -right-24 -top-28 size-[26rem] rounded-full bg-slate-800" />
      <div className="absolute -bottom-24 left-[6%] size-[22rem] rounded-full bg-slate-300" />
      <div className="absolute -left-20 top-[42%] size-64 rounded-full border-[26px] border-slate-300" />
      <div className="absolute -bottom-6 right-[7%] size-44 rotate-12 bg-slate-500" />
    </div>
  )
}

export default function App() {
  const [page, setPage] = useState<PageId>('today')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [toast, setToast] = useState<ToastData | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const collapsed = useSettings((s) => s.sidebarCollapsed)
  const toggleSidebar = useSettings((s) => s.toggleSidebar)
  const requestNewTask = useUi((s) => s.requestNewTask)
  const current = NAV.find((n) => n.id === page)!

  const closeToast = useCallback(() => setToast(null), [])
  const notify = useCallback((message: string, onUndo?: () => void) => {
    setToast({ id: Date.now(), message, onAction: onUndo, actionLabel: 'Annuler' })
  }, [])

  const newTask = () => {
    setPage('today')
    requestNewTask()
  }

    // Raccourcis : ? = aide, B = barre latérale, 1 à 5 = pages
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (settingsOpen || shortcutsOpen) return
      // e.code désigne la touche physique : fonctionne en AZERTY comme en QWERTY
      const digit = /^(?:Digit|Numpad)([1-5])$/.exec(e.code)
      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen(true)
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleSidebar()
      } else if (digit) {
        e.preventDefault()
        setPage(NAV[Number(digit[1]) - 1].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen, shortcutsOpen, toggleSidebar])

  const onImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const data = await readBackup(file)
    if (!data) {
      notify('Fichier de sauvegarde invalide')
      return
    }
    const previous = snapshot()
    restore(data)
    const n = data.tasks.length
    notify(`Sauvegarde importée (${n} tâche${n > 1 ? 's' : ''})`, () => restore(previous))
  }

  const accountItems: MenuItem[] = [
    { label: 'Paramètres', icon: Settings, onSelect: () => setSettingsOpen(true) },
    { label: 'Raccourcis clavier', icon: Keyboard, onSelect: () => setShortcutsOpen(true) },
  ]

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-dvh overflow-hidden bg-slate-100 md:flex">
        <Backdrop />

        {/* Barre latérale (PC) */}
        <Sidebar
          items={NAV}
          page={page}
          onNavigate={setPage}
          onNewTask={newTask}
          accountItems={accountItems}
          collapsed={collapsed}
          onToggle={toggleSidebar}
        />

        <div className="relative flex h-dvh min-w-0 flex-1 flex-col">
          {/* Barre du haut (mobile) */}
          <header className="relative z-20 flex shrink-0 items-center justify-between border-b border-line bg-white px-4 py-2.5 md:hidden">
            <Logo />
            <Menu
              label="Menu du compte"
              items={accountItems}
              align="right"
              buttonClassName="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-90"
            >
              <User className="size-4" />
            </Menu>
          </header>

          <main className="relative flex min-h-0 flex-1 items-center justify-center p-3 pb-[calc(4rem+env(safe-area-inset-bottom))] md:p-6">
            <div className="relative h-full max-h-[56rem] w-full max-w-6xl">
              {/* Verre dépoli : couche fixe, séparée du contenu qui défile */}
              <div
                aria-hidden
                className="absolute inset-0 rounded-soft border border-white/70 bg-white/65 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.3)] ring-1 ring-black/5 backdrop-blur-xl"
              />
              <ScrollArea resetKey={page} className="relative h-full rounded-soft">
                <div className="@container p-4 md:p-6">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={page}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      {page === 'today' ? (
                        <Today />
                      ) : (
                        <div className="grid animate-rise place-items-center rounded-soft border border-dashed border-slate-300 bg-white p-16 text-center">
                          <current.icon className="mb-3 size-7 text-slate-300" />
                          <p className="text-sm font-medium">{current.label}</p>
                          <p className="text-xs text-slate-400">Bientôt disponible</p>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </ScrollArea>
            </div>
          </main>
        </div>

        {/* Navigation (mobile) */}
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          {NAV.map(({ id, label, icon: Icon }) => {
            const isActive = page === id
            return (
              <button
                key={id}
                onClick={() => setPage(id)}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium leading-4 transition-colors active:scale-95 ${
                  isActive ? 'text-ink' : 'text-slate-400'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-bar"
                    className="absolute inset-x-4 top-0 h-0.5 bg-ink"
                    transition={SPRING}
                  />
                )}
                <Icon className="size-[18px]" />
                {label}
              </button>
            )
          })}
        </nav>

        <FocusBar />

        <SettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onExport={exportBackup}
          onImport={() => fileRef.current?.click()}
        />
        <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={onImportFile}
        />
        <Toast toast={toast} onClose={closeToast} />
      </div>
    </MotionConfig>
  )
}
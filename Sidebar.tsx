import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import {
  ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Plus, User, type LucideIcon,
} from 'lucide-react'
import Menu, { type MenuItem } from './Menu'
import { useStore } from '../store'
import { useSettings } from '../settings'
import { useNow } from '../useNow'
import { toKey } from '../lib'

export type NavItem<T extends string> = { id: T; label: string; icon: LucideIcon }

type Props<T extends string> = {
  items: readonly NavItem<T>[]
  page: T
  onNavigate: (id: T) => void
  onNewTask: () => void
  accountItems: MenuItem[]
  collapsed: boolean
  onToggle: () => void
}

const SPRING = { type: 'spring' as const, stiffness: 500, damping: 40 }

// Info-bulle affichée au survol quand la barre est réduite
function Tip({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-soft bg-ink px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-300"
    >
      {children}
    </span>
  )
}

// Bloc qui se replie en douceur quand la barre est réduite
function Fold({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return (
    <div
      aria-hidden={hidden}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ${
        hidden ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}

const KBD =
  'hidden rounded-soft border border-line bg-white/80 px-1 text-[10px] leading-4 text-slate-400 group-hover:block'

export default function Sidebar<T extends string>({
  items,
  page,
  onNavigate,
  onNewTask,
  accountItems,
  collapsed,
  onToggle,
}: Props<T>) {
  const tasks = useStore((s) => s.tasks)
  const name = useSettings((s) => s.name)
  const key = toKey(useNow())

  const todays = tasks.filter((t) => t.due === key)
  const done = todays.filter((t) => t.done).length
  const todo = todays.length - done
  const pct = todays.length ? Math.round((done / todays.length) * 100) : 0
  const initial = name.trim().charAt(0).toUpperCase()

  const fade = `transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`

  return (
    <aside
      className={`relative z-20 hidden h-dvh shrink-0 p-3 pr-0 transition-[width] duration-300 md:block ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div className="relative h-full">
        {/* Verre dépoli : couche fixe, séparée du contenu */}
        <div
          aria-hidden
          className="absolute inset-0 rounded-soft border border-white/70 bg-gradient-to-b from-white/75 to-white/55 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.3)] ring-1 ring-black/5 backdrop-blur-xl"
        />

        <div className="relative flex h-full flex-col p-2">
          {/* Logo */}
          <div className="mb-3 flex h-10 items-center gap-2.5 px-0.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-soft bg-brand-600 text-sm font-bold text-white shadow-sm">
              K
            </span>
            <span className={`overflow-hidden whitespace-nowrap text-base font-semibold tracking-tight ${fade}`}>
              Kotidia
            </span>
          </div>

          {/* Nouvelle tâche */}
          <div className="group relative mb-3">
            <button
              onClick={onNewTask}
              className="flex h-9 w-full items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-soft bg-ink text-sm font-medium text-white shadow-sm transition hover:bg-brand-500 active:scale-[0.98]"
            >
              <Plus className="size-4 shrink-0" />
              {!collapsed && (
                <>
                  Nouvelle tâche
                  <kbd className="ml-1 rounded-soft bg-white/15 px-1 text-[10px] leading-4">N</kbd>
                </>
              )}
            </button>
            <Tip show={collapsed}>Nouvelle tâche</Tip>
          </div>

          <Fold hidden={collapsed}>
            <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-widest text-slate-400">
              Navigation
            </p>
          </Fold>

          {/* Pages */}
          <nav className="space-y-0.5" aria-label="Navigation principale">
            {items.map(({ id, label, icon: Icon }, i) => {
              const active = page === id
              const count = id === 'today' ? todo : 0
              return (
                <div key={id} className="group relative">
                  <button
                    onClick={() => onNavigate(id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex h-9 w-full items-center gap-2.5 rounded-soft px-2.5 text-sm transition-colors active:scale-[0.98] ${
                      active ? 'font-medium text-ink' : 'text-slate-500 hover:bg-white/50 hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-soft bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/5"
                        transition={SPRING}
                      />
                    )}
                    <Icon className="relative size-4 shrink-0" strokeWidth={active ? 2.25 : 1.75} />
                    <span className={`relative flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap ${fade}`}>
                      <span className="flex-1 truncate text-left">{label}</span>
                      {count > 0 && (
                        <span className="rounded-full bg-ink px-1.5 text-[10px] font-medium leading-4 tabular-nums text-white group-hover:hidden">
                          {count}
                        </span>
                      )}
                      <kbd className={KBD}>{i + 1}</kbd>
                    </span>
                    {collapsed && count > 0 && (
                      <span className="absolute right-1 top-1 size-2 rounded-full bg-ink ring-2 ring-white" />
                    )}
                  </button>
                  <Tip show={collapsed}>{label}</Tip>
                </div>
              )
            })}
          </nav>

          <div className="flex-1" />

          {/* Résumé de la journée */}
          <Fold hidden={collapsed}>
            <div className="mb-2 rounded-soft border border-line bg-white/70 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Aujourd’hui</span>
                <span className="font-medium tabular-nums">
                  {todays.length ? `${done}/${todays.length}` : '—'}
                </span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-soft bg-slate-100">
                <div
                  className="h-full bg-ink transition-[width] duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </Fold>

          {/* Réduire / agrandir */}
          <div className="group relative">
            <button
              onClick={onToggle}
              aria-label={collapsed ? 'Agrandir la barre latérale' : 'Réduire la barre latérale'}
              className="relative flex h-9 w-full items-center gap-2.5 rounded-soft px-2.5 text-sm text-slate-500 transition hover:bg-white/50 hover:text-ink active:scale-[0.98]"
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4 shrink-0" />
              ) : (
                <PanelLeftClose className="size-4 shrink-0" />
              )}
              <span className={`flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap ${fade}`}>
                <span className="flex-1 text-left">Réduire</span>
                <kbd className={KBD}>B</kbd>
              </span>
            </button>
            <Tip show={collapsed}>Agrandir</Tip>
          </div>

          {/* Compte */}
          <div className="mt-2 border-t border-line/70 pt-2">
            <Menu
              label="Menu du compte"
              items={accountItems}
              align="left"
              className="w-full"
              buttonClassName="flex w-full items-center gap-2.5 rounded-soft p-0.5 pr-2 text-left transition hover:bg-white/50 aria-expanded:bg-white/60"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white">
                {initial || <User className="size-4" />}
              </span>
              <span className={`min-w-0 flex-1 overflow-hidden leading-tight ${fade}`}>
                <span className="block truncate text-sm font-medium">{name || 'Mon compte'}</span>
                <span className="block text-xs text-slate-400">Plan gratuit</span>
              </span>
              <ChevronsUpDown className={`size-3.5 shrink-0 text-slate-400 ${fade}`} />
            </Menu>
          </div>
        </div>
      </div>
    </aside>
  )
}
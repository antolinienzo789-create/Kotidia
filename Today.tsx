import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarClock, Check, List, Play, Plus } from 'lucide-react'
import { useStore, type Priority, type Repeat, type Task } from '../store'
import { useFocus } from '../focus'
import { useSettings } from '../settings'
import { useNow } from '../useNow'
import { greeting, lastDays, streak, toKey } from '../lib'
import {
  CAPACITY_OPTIONS, DURATION_OPTIONS, FOCUS_OPTIONS, PRIORITY, PRIORITY_OPTIONS,
  REPEAT_LABEL, REPEAT_OPTIONS, TIME_OPTIONS,
} from '../constants'
import { fmtDay, fmtMinutes, fmtSeconds } from '../format'
import { parseQuickAdd } from '../parse'
import Select, { type Option } from '../components/Select'
import TaskRow from '../components/TaskRow'
import Timeline from '../components/Timeline'
import HabitsPanel from '../components/HabitsPanel'
import Toast, { type ToastData } from '../components/Toast'
import { useUi } from '../ui'

type Filter = 'all' | 'todo' | 'done'
type Sort = 'recent' | 'priority' | 'time'
type View = 'list' | 'timeline'

const SORT_OPTIONS: Option<Sort>[] = [
  { value: 'recent', label: 'Plus récentes' },
  { value: 'priority', label: 'Par priorité' },
  { value: 'time', label: 'Par heure' },
]

const byRank = (a: Task, b: Task) => PRIORITY[a.priority].rank - PRIORITY[b.priority].rank
const byTime = (a: Task, b: Task) => (a.time || '99:99').localeCompare(b.time || '99:99')
const s = (n: number) => (n > 1 ? 's' : '')
const rise = (i: number) => ({ animationDelay: `${i * 55}ms` })

let handledTick = 0 // dernière demande « nouvelle tâche » déjà traitée

function ProgressRing({ pct }: { pct: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div
      className="relative grid size-16 shrink-0 place-items-center rounded-full border border-line bg-white"
      role="img"
      aria-label={`Progression du jour : ${pct}%`}
    >
      <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="4" className="stroke-slate-100" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="4"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="stroke-ink transition-all duration-700"
        />
      </svg>
      <span key={pct} className="animate-tick text-sm font-semibold tabular-nums">
        {pct}%
      </span>
    </div>
  )
}

export default function Today() {
  const {
    tasks, habits, capacity, focusLog,
    addTask, toggleTask, removeTask, restoreTask, restoreTasks, clearDone, carryOver, setCapacity,
  } = useStore()
  const focusMin = useFocus((st) => st.focusMin)
  const setFocusMin = useFocus((st) => st.setFocusMin)
  const startFocus = useFocus((st) => st.start)
  const phase = useFocus((st) => st.phase)
  const endsAt = useFocus((st) => st.endsAt)
  const segmentStart = useFocus((st) => st.segmentStart)
  const name = useSettings((st) => st.name)

  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [time, setTime] = useState('')
  const [duration, setDuration] = useState('0')
  const [repeat, setRepeat] = useState<Repeat>('none')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('recent')
  const [view, setView] = useState<View>('list')
  const [dismissedDay, setDismissedDay] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastData | null>(null)
  const [announce, setAnnounce] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // La date se met à jour toute seule (minuit, retour sur l'onglet)
  const now = useNow()
  const key = toKey(now)
  const nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  const closeToast = useCallback(() => setToast(null), [])
  const notify = useCallback((message: string, onUndo?: () => void) => {
    setToast({ id: Date.now(), message, onAction: onUndo, actionLabel: 'Annuler' })
  }, [])

    // « Nouvelle tâche » depuis la barre latérale
  const newTaskTick = useUi((st) => st.newTaskTick)
  useEffect(() => {
    if (newTaskTick > handledTick) {
      handledTick = newTaskTick
      inputRef.current?.focus()
    }
  }, [newTaskTick])

  // Raccourci : N = nouvelle tâche
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable
      if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const week = lastDays(7)

  const todays = tasks.filter((t) => t.due === key)
  const overdue = tasks.filter((t) => !t.done && t.due < key)
  const dismissed = dismissedDay === key
  const done = todays.filter((t) => t.done).length
  const todo = todays.length - done
  const pct = todays.length ? Math.round((done / todays.length) * 100) : 0

  const isLate = (t: Task) => !t.done && t.time !== '' && t.time < nowHM
  const lateCount = todays.filter(isLate).length

  const next = todays.filter((t) => !t.done).sort((a, b) => byRank(a, b) || byTime(a, b))[0]

  // Charge du jour
  const plannedMin = todays.reduce((sum, t) => sum + t.duration, 0)
  const doneMin = todays.filter((t) => t.done).reduce((sum, t) => sum + t.duration, 0)
  const plannedPct = capacity ? Math.min(100, (plannedMin / capacity) * 100) : 0
  const donePct = capacity ? Math.min(100, (doneMin / capacity) * 100) : 0
  const overload = plannedMin - capacity

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'Toutes', count: todays.length },
    { id: 'todo', label: 'À faire', count: todo },
    { id: 'done', label: 'Terminées', count: done },
  ]

  const visible = todays
    .filter((t) => (filter === 'all' ? true : filter === 'done' ? t.done : !t.done))
    .sort((a, b) => (sort === 'priority' ? byRank(a, b) : sort === 'time' ? byTime(a, b) : 0))

  const habitsDone = habits.filter((h) => h.days.includes(key)).length
  const bestStreak = Math.max(0, ...habits.map((h) => streak(h.days)))

  // Temps de focus du jour, y compris la session en cours
  const liveSec =
    phase === 'focus' && endsAt != null && segmentStart != null
      ? Math.max(0, Math.floor((Date.now() - segmentStart) / 1000))
      : 0
  const focusSec = (focusLog[key] ?? 0) + liveSec

  const date = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  // Saisie rapide : "Appeler Paul 14h30 ~30min !haute chaque jour"
  const parsed = parseQuickAdd(title)
  const hints = [
    parsed.time ? `à ${parsed.time}` : '',
    parsed.duration ? fmtMinutes(parsed.duration) : '',
    parsed.priority ? `priorité ${PRIORITY[parsed.priority].label.toLowerCase()}` : '',
    parsed.repeat !== 'none' ? REPEAT_LABEL[parsed.repeat] : '',
  ].filter(Boolean)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!parsed.title) {
      inputRef.current?.focus()
      return
    }
    addTask({
      title: parsed.title,
      priority: parsed.priority ?? priority,
      time: parsed.time || time,
      duration: parsed.duration || Number(duration),
      repeat: parsed.repeat !== 'none' ? parsed.repeat : repeat,
    })
    setAnnounce(`Tâche ajoutée : ${parsed.title}`)
    setTitle('')
    setTime('')
    setDuration('0')
    setRepeat('none')
    setFilter((f) => (f === 'done' ? 'all' : f))
  }

  // Termine / rouvre une tâche. Pour une tâche récurrente, annonce la prochaine occurrence.
  const toggle = (id: string) => {
    const before = tasks.find((t) => t.id === id)
    toggleTask(id)
    if (!before || before.done || before.repeat === 'none') return
    const after = useStore.getState().tasks
    const spawnedId = after.find((t) => t.id === id)?.spawnedId
    const spawned = after.find((t) => t.id === spawnedId)
    if (spawned) notify(`Prochaine occurrence : ${fmtDay(spawned.due)}`, () => toggleTask(id))
  }

  const deleteTask = (id: string) => {
    const index = tasks.findIndex((t) => t.id === id)
    const task = tasks[index]
    if (!task) return
    removeTask(id)
    notify('Tâche supprimée', () => restoreTask(task, index))
  }

  const clearCompleted = () => {
    const removed = todays.filter((t) => t.done)
    if (removed.length === 0) return
    clearDone(key)
    notify(`${removed.length} tâche${s(removed.length)} effacée${s(removed.length)}`, () =>
      restoreTasks(removed),
    )
  }

  const moveOverdue = () => {
    const n = overdue.length
    carryOver(key)
    notify(`${n} tâche${s(n)} reportée${s(n)} à aujourd’hui`)
  }

  const stats = [
    { label: 'À faire', value: String(todo), hint: 'tâches restantes' },
    { label: 'Terminées', value: String(done), hint: "aujourd'hui" },
    { label: 'Focus', value: focusSec ? fmtSeconds(focusSec) : '0 min', hint: 'temps concentré' },
    {
      label: 'Habitudes',
      value: `${habitsDone}/${habits.length}`,
      hint: bestStreak ? `série max : ${bestStreak} j` : 'validées aujourd’hui',
    },
  ]

  return (
    <div className="space-y-5">
      <p role="status" className="sr-only">
        {announce}
      </p>

      {/* En-tête */}
      <header className="flex animate-rise items-center justify-between gap-4" style={rise(0)}>
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500">{date}</p>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight">
            {greeting()}
            {name ? `, ${name}` : ''}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {todo === 0
              ? todays.length === 0
                ? 'Votre journée est vide : ajoutez votre première tâche.'
                : 'Tout est terminé pour aujourd’hui. Bravo !'
              : `Il vous reste ${todo} tâche${s(todo)} aujourd’hui${
                  lateCount ? `, dont ${lateCount} en retard` : ''
                }.`}
          </p>
        </div>
        <ProgressRing pct={pct} />
      </header>

      {/* Tâches des jours précédents */}
      {overdue.length > 0 && !dismissed && (
        <section
          className="flex animate-rise flex-wrap items-center gap-x-4 gap-y-2 rounded-soft border border-line bg-white p-3 pl-4"
          style={rise(1)}
        >
          <p className="min-w-0 flex-1 basis-56 text-sm">
            {overdue.length} tâche{s(overdue.length)} non terminée{s(overdue.length)} des jours
            précédents.
          </p>
          <div className="flex gap-2">
            <button
              onClick={moveOverdue}
              className="h-8 rounded-soft bg-ink px-3 text-xs font-medium text-white transition hover:bg-brand-500 active:scale-[0.97]"
            >
              Reporter à aujourd’hui
            </button>
            <button
              onClick={() => setDismissedDay(key)}
              className="h-8 rounded-soft border border-line px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50 active:scale-[0.97]"
            >
              Ignorer
            </button>
          </div>
        </section>
      )}

      {/* À faire en premier */}
      {next && (
        <section
          className="flex animate-rise flex-wrap items-center gap-x-4 gap-y-3 rounded-soft border border-line bg-white p-4"
          style={rise(1)}
        >
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">
              À faire en premier
            </p>
            <p key={next.id} className="mt-1 animate-tick truncate text-base font-medium">
              {next.title}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <span className={`size-1.5 rounded-full ${PRIORITY[next.priority].dot}`} />
              Priorité {PRIORITY[next.priority].label.toLowerCase()}
              {next.time && <span className="tabular-nums"> · {next.time}</span>}
              {next.duration > 0 && <span> · {fmtMinutes(next.duration)}</span>}
              {isLate(next) && <span className="font-medium text-ink"> · en retard</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select
              variant="ghost"
              align="right"
              label="Durée du focus"
              value={String(focusMin)}
              onChange={(v) => setFocusMin(Number(v))}
              options={FOCUS_OPTIONS}
            />
            <button
              onClick={() => startFocus(next.id)}
              className="flex h-9 items-center gap-1.5 rounded-soft border border-line px-3 text-sm font-medium text-ink transition hover:bg-slate-50 active:scale-[0.97]"
            >
              <Play className="size-4" />
              Focus
            </button>
            <button
              onClick={() => toggle(next.id)}
              className="flex h-9 items-center gap-1.5 rounded-soft bg-ink px-3 text-sm font-medium text-white transition hover:bg-brand-500 active:scale-[0.97]"
            >
              <Check className="size-4" />
              Terminer
            </button>
          </div>
        </section>
      )}

      {/* Statistiques */}
      <section
        className="grid animate-rise grid-cols-2 gap-px overflow-hidden rounded-soft border border-line bg-line @2xl:grid-cols-4"
        style={rise(2)}
      >
        {stats.map((st) => (
          <div key={st.label} className="bg-white p-4">
            <p className="text-xs text-slate-500">{st.label}</p>
            <p key={st.value} className="mt-2 animate-tick text-2xl font-semibold tabular-nums">
              {st.value}
            </p>
            <p className="text-xs text-slate-400">{st.hint}</p>
          </div>
        ))}
      </section>

      {/* Charge du jour */}
      {todays.length > 0 && (
        <section
          className="animate-rise rounded-soft border border-line bg-white p-4"
          style={rise(3)}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-medium">Charge du jour</h2>
              <p className="text-xs text-slate-500">
                {plannedMin === 0 ? (
                  'Ajoutez une durée à vos tâches pour mesurer la charge de la journée.'
                ) : (
                  <>
                    <span className="tabular-nums">{fmtMinutes(plannedMin)}</span> planifiées ·{' '}
                    <span className="tabular-nums">{fmtMinutes(doneMin)}</span> terminées
                    {overload > 0 && (
                      <span className="font-medium text-ink">
                        {' '}
                        · surcharge de {fmtMinutes(overload)}
                      </span>
                    )}
                  </>
                )}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1 text-xs text-slate-400">
              Capacité
              <Select
                variant="ghost"
                align="right"
                label="Capacité de la journée"
                value={String(capacity)}
                onChange={(v) => setCapacity(Number(v))}
                options={CAPACITY_OPTIONS}
              />
            </div>
          </div>
          <div className="relative mt-3 h-1.5 overflow-hidden rounded-soft bg-slate-100">
            <div
              className="absolute inset-y-0 left-0 bg-slate-300 transition-[width] duration-500"
              style={{ width: `${plannedPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-ink transition-[width] duration-500"
              style={{ width: `${donePct}%` }}
            />
          </div>
        </section>
      )}

      <div className="grid animate-rise gap-5 @3xl:grid-cols-3" style={rise(3)}>
        {/* Tâches */}
        <section className="rounded-soft border border-line bg-white @3xl:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4">
            {view === 'list' ? (
              <nav className="flex gap-4" aria-label="Filtrer les tâches">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setFilter(t.id)}
                    className={`relative py-3 text-xs font-medium transition-colors ${
                      filter === t.id ? 'text-ink' : 'text-slate-500 hover:text-ink'
                    }`}
                  >
                    {t.label}
                    <span key={t.count} className="ml-1.5 inline-block animate-tick text-slate-400">
                      {t.count}
                    </span>
                    {filter === t.id && (
                      <motion.span
                        layoutId="tab-underline"
                        className="absolute inset-x-0 -bottom-px h-0.5 bg-ink"
                        transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                      />
                    )}
                  </button>
                ))}
              </nav>
            ) : (
              <span className="py-3 text-xs font-medium">Planning du jour</span>
            )}

            <div className="flex items-center gap-2">
              {view === 'list' && (
                <Select
                  variant="ghost"
                  align="right"
                  label="Trier les tâches"
                  value={sort}
                  onChange={setSort}
                  options={SORT_OPTIONS}
                />
              )}
              <div className="flex overflow-hidden rounded-soft border border-line">
                {(
                  [
                    { id: 'list', label: 'Vue liste', icon: List },
                    { id: 'timeline', label: 'Vue planning', icon: CalendarClock },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setView(id)}
                    aria-label={label}
                    aria-pressed={view === id}
                    title={label}
                    className={`grid size-7 place-items-center transition-colors ${
                      view === id ? 'bg-slate-100 text-ink' : 'text-slate-400 hover:text-ink'
                    }`}
                  >
                    <Icon className="size-3.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-2 border-b border-line p-3">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nouvelle tâche (N) — ex : Appeler Paul 14h30 ~30min !haute"
                className="h-9 min-w-0 flex-1 rounded-soft border border-line bg-white px-3 text-sm placeholder:text-slate-400 focus:border-brand-500"
              />
              <button
                type="submit"
                aria-label="Ajouter la tâche"
                className="flex h-9 items-center gap-1.5 rounded-soft bg-brand-600 px-3 text-sm font-medium text-white transition hover:bg-brand-500 active:scale-[0.97]"
              >
                <Plus className="size-4" />
                <span className="hidden sm:inline">Ajouter</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select
                label="Priorité"
                className="w-32"
                value={priority}
                onChange={setPriority}
                options={PRIORITY_OPTIONS}
              />
              <Select
                label="Heure"
                className="w-28"
                value={time}
                onChange={setTime}
                options={TIME_OPTIONS}
              />
              <Select
                label="Durée estimée"
                className="w-32"
                value={duration}
                onChange={setDuration}
                options={DURATION_OPTIONS}
              />
              <Select
                label="Répétition"
                className="w-44"
                value={repeat}
                onChange={setRepeat}
                options={REPEAT_OPTIONS}
              />
            </div>
            {hints.length > 0 && (
              <p key={hints.join('|')} className="animate-tick text-xs text-slate-500">
                Détecté : <span className="font-medium text-ink">{hints.join(' · ')}</span>
              </p>
            )}
          </form>

          {view === 'timeline' ? (
            <Timeline tasks={todays} onToggle={toggle} onFocus={startFocus} />
          ) : (
            <>
              <ul className="relative divide-y divide-line">
                <AnimatePresence mode="popLayout" initial={false}>
                  {visible.map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      late={isLate(t)}
                      onToggle={toggle}
                      onDelete={deleteTask}
                    />
                  ))}
                </AnimatePresence>
              </ul>

              {visible.length === 0 && (
                <div className="m-4 animate-tick rounded-soft border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400">
                  {todays.length === 0 ? 'Aucune tâche pour le moment' : 'Aucune tâche dans ce filtre.'}
                </div>
              )}

              {done > 0 && (
                <div className="flex animate-tick items-center justify-between border-t border-line px-4 py-2.5 text-xs text-slate-500">
                  <span>
                    {done} terminée{s(done)} sur {todays.length}
                  </span>
                  <button
                    onClick={clearCompleted}
                    className="rounded-soft px-2 py-1 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-ink active:scale-95"
                  >
                    Effacer les terminées
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Colonne de droite */}
        <div className="space-y-5">
          <HabitsPanel onNotify={notify} />

          {/* Semaine */}
          <section className="rounded-soft border border-line bg-white">
            <div className="border-b border-line px-4 py-3">
              <h2 className="text-sm font-medium">Cette semaine</h2>
              <p className="text-xs text-slate-400">Habitudes complétées par jour</p>
            </div>
            <div className="grid grid-cols-7 gap-2 p-4">
              {week.map((d) => {
                const count = habits.filter((h) => h.days.includes(d.key)).length
                const p = habits.length ? (count / habits.length) * 100 : 0
                return (
                  <div key={d.key} className="space-y-1.5 text-center">
                    <div
                      title={`${count}/${habits.length}`}
                      className="relative h-16 overflow-hidden rounded-soft bg-slate-100"
                    >
                      <div
                        className={`absolute inset-x-0 bottom-0 transition-[height] duration-500 ${
                          d.isToday ? 'bg-brand-500' : 'bg-slate-300'
                        }`}
                        style={{ height: `${p}%` }}
                      />
                    </div>
                    <p
                      className={`text-xs capitalize ${d.isToday ? 'font-medium text-ink' : 'text-slate-400'}`}
                    >
                      {d.label}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </div>

      <Toast toast={toast} onClose={closeToast} />
    </div>
  )
}
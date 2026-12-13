import { forwardRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Check, ChevronRight, MoreHorizontal, Pencil, Play,
  Repeat as RepeatIcon, RotateCcw, Trash2, X,
} from 'lucide-react'
import { useStore, type Task } from '../store'
import { useFocus } from '../focus'
import {
  PRIORITY, PRIORITY_OPTIONS, REPEAT_LABEL, REPEAT_OPTIONS, withDuration, withTime,
} from '../constants'
import { fmtMinutes, fmtSeconds } from '../format'
import Select from './Select'
import Menu, { type MenuItem } from './Menu'
import InlineEdit from './InlineEdit'
import Checkbox from './Checkbox'

type Props = {
  task: Task
  late: boolean
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500">{label}</span>
      {children}
    </div>
  )
}

const TaskRow = forwardRef<HTMLLIElement, Props>(function TaskRow(
  { task, late, onToggle, onDelete },
  ref,
) {
  const { updateTask, addSubtask, toggleSubtask, removeSubtask } = useStore()
  const focusing = useFocus((s) => s.taskId === task.id && s.phase === 'focus')
  const startFocus = useFocus((s) => s.start)
  const stopFocus = useFocus((s) => s.stop)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [sub, setSub] = useState('')

  const subsDone = task.subtasks.filter((s) => s.done).length
  const subPct = task.subtasks.length ? (subsDone / task.subtasks.length) * 100 : 0
  const chip = [task.time, task.duration ? fmtMinutes(task.duration) : ''].filter(Boolean).join(' · ')

  const toggle = () => {
    if (!task.done && focusing) stopFocus()
    onToggle(task.id)
  }

  const submitSub = (e: FormEvent) => {
    e.preventDefault()
    const v = sub.trim()
    if (!v) return
    addSubtask(task.id, v)
    setSub('')
  }

  const focusItem: MenuItem = {
    label: 'Démarrer le focus',
    icon: Play,
    onSelect: () => startFocus(task.id),
  }

  const items: MenuItem[] = [
    ...(task.done ? [] : [focusItem]),
    { label: 'Renommer', icon: Pencil, onSelect: () => setEditing(true) },
    {
      label: task.done ? 'Rouvrir' : 'Marquer comme terminée',
      icon: task.done ? RotateCcw : Check,
      onSelect: toggle,
    },
    {
      label: 'Supprimer',
      icon: Trash2,
      danger: true,
      separatorBefore: true,
      onSelect: () => onDelete(task.id),
    },
  ]

  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.24, ease: EASE }}
      className="bg-white"
    >
      <div className="group relative flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-paper">
        <Checkbox checked={task.done} onChange={toggle} label="Terminer la tâche" />

        {editing ? (
          <InlineEdit
            value={task.title}
            onSave={(title) => updateTask(task.id, { title })}
            onClose={() => setEditing(false)}
            className="flex-1"
          />
        ) : (
          <span
            onDoubleClick={() => setEditing(true)}
            title="Double-cliquez pour renommer"
            className="min-w-0 flex-1 truncate text-sm"
          >
            <span className={`strike ${task.done ? 'is-done' : ''}`}>{task.title}</span>
          </span>
        )}

        {focusing && (
          <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
            <span className="size-1.5 animate-pulse rounded-full bg-ink" />
            Focus
          </span>
        )}
        {task.repeat !== 'none' && (
          <span title={`Se répète ${REPEAT_LABEL[task.repeat]}`} className="text-slate-400">
            <RepeatIcon className="size-3.5" />
          </span>
        )}
        {chip && (
          <span
            title={late ? 'En retard' : undefined}
            className={`rounded-soft px-1.5 py-0.5 text-xs tabular-nums ${
              late ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {chip}
          </span>
        )}
        {task.subtasks.length > 0 && (
          <span className="text-xs tabular-nums text-slate-400">
            {subsDone}/{task.subtasks.length}
          </span>
        )}
        <span className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
          <span className={`size-1.5 rounded-full ${PRIORITY[task.priority].dot}`} />
          {PRIORITY[task.priority].label}
        </span>

        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? 'Masquer les détails' : 'Afficher les détails'}
          className="grid size-6 place-items-center rounded-soft text-slate-300 transition hover:bg-slate-100 hover:text-ink active:scale-90"
        >
          <ChevronRight className={`size-4 transition-transform duration-300 ${open ? 'rotate-90' : ''}`} />
        </button>

        <Menu
          label={`Actions pour ${task.title}`}
          buttonClassName="grid size-7 place-items-center rounded-soft text-slate-400 transition hover:bg-slate-100 hover:text-ink active:scale-90 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 md:aria-expanded:opacity-100"
          items={items}
        >
          <MoreHorizontal className="size-4" />
        </Menu>

        {/* Avancement des sous-tâches : fin trait au bas de la ligne */}
        {task.subtasks.length > 0 && (
          <span
            aria-hidden
            className="absolute bottom-0 left-0 h-px bg-ink transition-[width] duration-500"
            style={{ width: `${subPct}%` }}
          />
        )}
      </div>

      {/* Détails : s'ouvrent et se ferment en douceur */}
      <div
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3 border-t border-line bg-paper py-3 pl-11 pr-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Field label="Priorité">
                <Select
                  label="Priorité"
                  className="w-32"
                  value={task.priority}
                  onChange={(priority) => updateTask(task.id, { priority })}
                  options={PRIORITY_OPTIONS}
                />
              </Field>
              <Field label="Heure">
                <Select
                  label="Heure"
                  className="w-28"
                  value={task.time}
                  onChange={(time) => updateTask(task.id, { time })}
                  options={withTime(task.time)}
                />
              </Field>
              <Field label="Durée">
                <Select
                  label="Durée estimée"
                  className="w-32"
                  value={String(task.duration)}
                  onChange={(v) => updateTask(task.id, { duration: Number(v) })}
                  options={withDuration(task.duration)}
                />
              </Field>
              <Field label="Répétition">
                <Select
                  label="Répétition"
                  className="w-44"
                  value={task.repeat}
                  onChange={(repeat) => updateTask(task.id, { repeat })}
                  options={REPEAT_OPTIONS}
                />
              </Field>
            </div>

            {task.spent > 0 && (
              <p className="text-xs text-slate-500">
                Temps de focus sur cette tâche :{' '}
                <span className="font-medium tabular-nums text-ink">{fmtSeconds(task.spent)}</span>
              </p>
            )}

            <div>
              <p className="mb-1 text-xs font-medium text-slate-500">Sous-tâches</p>
              <ul>
                <AnimatePresence initial={false}>
                  {task.subtasks.map((s) => (
                    <motion.li
                      key={s.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-center gap-2.5 py-1">
                        <Checkbox
                          size="sm"
                          checked={s.done}
                          onChange={() => toggleSubtask(task.id, s.id)}
                          label="Terminer la sous-tâche"
                        />
                        <span className="flex-1 text-sm">
                          <span className={`strike ${s.done ? 'is-done' : ''}`}>{s.title}</span>
                        </span>
                        <button
                          onClick={() => removeSubtask(task.id, s.id)}
                          aria-label="Supprimer la sous-tâche"
                          className="text-slate-300 transition hover:text-ink active:scale-90"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              <form onSubmit={submitSub} className="mt-1 flex gap-2">
                <input
                  value={sub}
                  onChange={(e) => setSub(e.target.value)}
                  placeholder="Ajouter une sous-tâche…"
                  className="h-8 min-w-0 flex-1 rounded-soft border border-line bg-white px-2.5 text-sm placeholder:text-slate-400 focus:border-brand-500"
                />
                <button className="h-8 rounded-soft border border-line bg-white px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50 active:scale-[0.97]">
                  Ajouter
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </motion.li>
  )
})

export default TaskRow
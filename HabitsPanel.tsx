import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore, todayKey } from '../store'
import { lastDays, streak } from '../lib'
import Menu from './Menu'
import InlineEdit from './InlineEdit'
import Checkbox from './Checkbox'

type Props = { onNotify: (message: string, onUndo?: () => void) => void }

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

export default function HabitsPanel({ onNotify }: Props) {
  const { habits, addHabit, renameHabit, removeHabit, restoreHabit, toggleHabit } = useStore()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [editId, setEditId] = useState<string | null>(null)

  const key = todayKey()
  const week = lastDays(7)
  const doneCount = habits.filter((h) => h.days.includes(key)).length

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = name.trim()
    if (!v) return
    addHabit(v)
    setName('')
  }

  const remove = (id: string) => {
    const index = habits.findIndex((h) => h.id === id)
    const habit = habits[index]
    if (!habit) return
    removeHabit(id)
    onNotify('Habitude supprimée', () => restoreHabit(habit, index))
  }

  return (
    <section className="rounded-soft border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h2 className="text-sm font-medium">Habitudes</h2>
        <div className="flex items-center gap-2">
          <span className="text-xs tabular-nums text-slate-400">
            {doneCount}/{habits.length}
          </span>
          <button
            onClick={() => {
              setAdding((a) => !a)
              setName('')
            }}
            aria-label={adding ? 'Fermer' : 'Ajouter une habitude'}
            aria-expanded={adding}
            className="grid size-6 place-items-center rounded-soft text-slate-500 transition hover:bg-slate-100 hover:text-ink active:scale-90"
          >
            <Plus className={`size-4 transition-transform duration-300 ${adding ? 'rotate-45' : ''}`} />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {adding && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="overflow-hidden"
          >
            <form onSubmit={submit} className="flex gap-2 border-b border-line p-3">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setAdding(false)
                    setName('')
                  }
                }}
                placeholder="Nom de l'habitude…"
                className="h-8 min-w-0 flex-1 rounded-soft border border-line bg-white px-2.5 text-sm placeholder:text-slate-400 focus:border-brand-500"
              />
              <button className="h-8 rounded-soft bg-brand-600 px-3 text-xs font-medium text-white transition hover:bg-brand-500 active:scale-[0.97]">
                Ajouter
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <ul className="relative divide-y divide-line">
        <AnimatePresence mode="popLayout" initial={false}>
          {habits.map((h) => {
            const on = h.days.includes(key)
            return (
              <motion.li
                key={h.id}
                layout="position"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.24, ease: EASE }}
                className="group bg-white px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={on}
                    onChange={() => toggleHabit(h.id)}
                    label={`Valider ${h.name}`}
                  />

                  {editId === h.id ? (
                    <InlineEdit
                      value={h.name}
                      onSave={(v) => renameHabit(h.id, v)}
                      onClose={() => setEditId(null)}
                      className="flex-1"
                    />
                  ) : (
                    <span
                      onDoubleClick={() => setEditId(h.id)}
                      className="min-w-0 flex-1 truncate text-sm"
                    >
                      {h.name}
                    </span>
                  )}

                  <span className="text-xs tabular-nums text-slate-400">{streak(h.days)} j</span>

                  <Menu
                    label={`Actions pour ${h.name}`}
                    buttonClassName="grid size-7 place-items-center rounded-soft text-slate-400 transition hover:bg-slate-100 hover:text-ink active:scale-90 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 md:aria-expanded:opacity-100"
                    items={[
                      { label: 'Renommer', icon: Pencil, onSelect: () => setEditId(h.id) },
                      {
                        label: 'Supprimer',
                        icon: Trash2,
                        danger: true,
                        separatorBefore: true,
                        onSelect: () => remove(h.id),
                      },
                    ]}
                  >
                    <MoreHorizontal className="size-4" />
                  </Menu>
                </div>

                {/* 7 derniers jours : cliquez pour corriger un jour oublié */}
                <div className="mt-2 flex gap-1 pl-7">
                  {week.map((d) => {
                    const checked = h.days.includes(d.key)
                    return (
                      <button
                        key={d.key}
                        onClick={() => toggleHabit(h.id, d.key)}
                        aria-pressed={checked}
                        aria-label={`${h.name}, ${d.label}`}
                        title={d.isToday ? `${d.label} (aujourd’hui)` : d.label}
                        className={`size-3.5 rounded-soft transition active:scale-75 ${
                          checked ? 'bg-brand-500' : 'bg-slate-100 hover:bg-slate-200'
                        } ${d.isToday ? 'ring-1 ring-ink ring-offset-1' : ''}`}
                      />
                    )
                  })}
                </div>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>

      {habits.length === 0 && (
        <p className="m-4 animate-tick rounded-soft border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
          Aucune habitude. Cliquez sur + pour en créer une.
        </p>
      )}
    </section>
  )
}
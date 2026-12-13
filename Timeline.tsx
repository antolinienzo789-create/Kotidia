import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import type { Task } from '../store'
import { fmtMinutes } from '../format'
import Checkbox from './Checkbox'

type Props = {
  tasks: Task[]
  onToggle: (id: string) => void
  onFocus: (id: string) => void
}

const HOUR = 56 // hauteur d'une heure, en pixels
const PAD = 12
const BAR = { high: 'border-l-ink', medium: 'border-l-slate-500', low: 'border-l-slate-300' }

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
const hhmm = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

type Block = { task: Task; start: number; end: number; lane: number; lanes: number }

// Place les tâches côte à côte quand elles se chevauchent
function layout(tasks: Task[]): Block[] {
  const items: Block[] = tasks
    .map((task) => {
      const start = toMin(task.time)
      return { task, start, end: Math.min(1440, start + (task.duration || 30)), lane: 0, lanes: 1 }
    })
    .sort((a, b) => a.start - b.start || a.end - b.end)

  const laneEnds: number[] = []
  for (const it of items) {
    let lane = laneEnds.findIndex((end) => end <= it.start)
    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(it.end)
    } else {
      laneEnds[lane] = it.end
    }
    it.lane = lane
  }
  for (const it of items) {
    let max = it.lane
    for (const o of items) {
      if (o.start < it.end && o.end > it.start) max = Math.max(max, o.lane)
    }
    it.lanes = max + 1
  }
  return items
}

export default function Timeline({ tasks, onToggle, onFocus }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(() => new Date())

  const blocks = layout(tasks.filter((t) => t.time))
  const unscheduled = tasks.filter((t) => !t.time)

  const from = Math.min(7 * 60, ...blocks.map((b) => Math.floor(b.start / 60) * 60))
  const to = Math.min(1440, Math.max(21 * 60, ...blocks.map((b) => Math.ceil(b.end / 60) * 60)))
  const height = ((to - from) / 60) * HOUR + PAD * 2
  const y = (min: number) => PAD + ((min - from) / 60) * HOUR
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const hours = Array.from({ length: (to - from) / 60 + 1 }, (_, i) => from + i * 60)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  // Au chargement, on amène l'heure actuelle dans la zone visible
  useEffect(() => {
    if (nowMin < from || nowMin > to) return
    box.current?.scrollTo({ top: Math.max(0, y(nowMin) - 90), behavior: 'smooth' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      <div ref={box} className="relative max-h-[28rem] overflow-y-auto overscroll-contain">
        <div className="relative" style={{ height }}>
          {hours.map((h) => (
            <div key={h} className="absolute inset-x-0 border-t border-line" style={{ top: y(h) }}>
              <span className="absolute left-0 w-12 -translate-y-1/2 bg-white pr-2 text-right text-[10px] tabular-nums text-slate-400">
                {hhmm(h)}
              </span>
            </div>
          ))}

          <div className="absolute inset-y-0 left-14 right-3">
            {blocks.map(({ task, start, end, lane, lanes }) => {
              const h = Math.max(((end - start) / 60) * HOUR, 26)
              return (
                <div
                  key={task.id}
                  className={`group absolute animate-rise overflow-hidden rounded-soft border border-l-2 px-2 py-1 text-xs ${
                    BAR[task.priority]
                  } ${
                    task.done
                      ? 'border-line bg-slate-100 text-slate-400'
                      : 'border-slate-300 bg-white shadow-sm'
                  }`}
                  style={{
                    top: y(start),
                    height: h - 2,
                    left: `calc(${(lane / lanes) * 100}% + 2px)`,
                    width: `calc(${100 / lanes}% - 4px)`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Checkbox
                      size="sm"
                      checked={task.done}
                      onChange={() => onToggle(task.id)}
                      label="Terminer la tâche"
                    />
                    <span className={`min-w-0 flex-1 truncate text-sm ${task.done ? 'line-through' : 'text-ink'}`}>
                      {task.title}
                    </span>
                    {!task.done && (
                      <button
                        onClick={() => onFocus(task.id)}
                        aria-label="Démarrer le focus"
                        className="grid size-5 place-items-center rounded-soft text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-ink group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <Play className="size-3" />
                      </button>
                    )}
                  </div>
                  {h >= 44 && (
                    <p className="mt-0.5 pl-6 tabular-nums text-slate-400">
                      {hhmm(start)} – {hhmm(end)}
                      {task.duration > 0 && ` · ${fmtMinutes(task.duration)}`}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          {nowMin >= from && nowMin <= to && (
            <div
              className="pointer-events-none absolute inset-x-0 z-10 -translate-y-1/2"
              style={{ top: y(nowMin) }}
            >
              <div className="flex items-center">
                <span className="w-12 bg-white pr-1 text-right text-[10px] font-semibold tabular-nums text-ink">
                  {hhmm(nowMin)}
                </span>
                <span className="size-1.5 rounded-full bg-ink" />
                <span className="h-px flex-1 bg-ink" />
              </div>
            </div>
          )}
        </div>
      </div>

      {tasks.length === 0 && (
        <p className="m-4 rounded-soft border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
          Aucune tâche aujourd’hui.
        </p>
      )}

      {unscheduled.length > 0 && (
        <div className="border-t border-line p-4">
          <p className="mb-2 text-xs font-medium text-slate-500">
            Sans horaire ({unscheduled.length})
          </p>
          <ul className="space-y-1.5">
            {unscheduled.map((t) => (
              <li key={t.id} className="flex items-center gap-2.5">
                <Checkbox
                  size="sm"
                  checked={t.done}
                  onChange={() => onToggle(t.id)}
                  label="Terminer la tâche"
                />
                <span className="flex-1 truncate text-sm">
                  <span className={`strike ${t.done ? 'is-done' : ''}`}>{t.title}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-400">
            Ajoutez une heure dans les détails d’une tâche pour la placer dans le planning.
          </p>
        </div>
      )}
    </div>
  )
}
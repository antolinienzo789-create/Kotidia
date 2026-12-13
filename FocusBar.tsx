import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Coffee, Pause, Play, Square } from 'lucide-react'
import { useFocus } from '../focus'
import { useStore } from '../store'
import { fmtClock } from '../format'

export default function FocusBar() {
  const { taskId, phase, endsAt, remaining, totalMs, pause, resume, stop, start, tick } = useFocus()
  const task = useStore((s) => s.tasks.find((t) => t.id === taskId))
  const toggleTask = useStore((s) => s.toggleTask)
  const [, refresh] = useState(0)

  // Fait avancer le compte à rebours chaque seconde, même si l'utilisateur change de page
  useEffect(() => {
    if (!taskId) return
    tick()
    const timer = setInterval(() => {
      refresh((n) => n + 1)
      tick()
    }, 1000)
    return () => clearInterval(timer)
  }, [taskId, tick])

  const ms = endsAt != null ? Math.max(0, endsAt - Date.now()) : (remaining ?? 0)
  const running = endsAt != null
  const progress = totalMs ? Math.min(1, Math.max(0, 1 - ms / totalMs)) : 0

  // Affiche le temps restant dans l'onglet du navigateur
  useEffect(() => {
    if (!taskId) return
    const original = document.title
    document.title = `${fmtClock(ms)} · ${phase === 'focus' ? 'Focus' : 'Pause'}`
    return () => {
      document.title = original
    }
  }, [taskId, phase, ms])

  const finishTask = () => {
    if (!taskId) return
    stop()
    if (task && !task.done) toggleTask(taskId)
  }

  const btn =
    'grid size-8 place-items-center rounded-soft border border-line text-slate-600 transition hover:bg-slate-50 hover:text-ink active:scale-90'

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[55] flex justify-center px-4 md:bottom-6 md:justify-end md:pr-6">
      <AnimatePresence>
        {taskId && (
          <motion.div
            key="focus-bar"
            role="timer"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 500, damping: 36 }}
            className="pointer-events-auto w-full max-w-sm overflow-hidden rounded-soft border border-line bg-white shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)]"
          >
            <div className="h-0.5 bg-slate-100">
              <div
                className="h-full bg-ink transition-[width] duration-1000 ease-linear"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <div className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-slate-400">
                  {phase === 'focus' ? (
                    <>
                      <span className={`size-1.5 rounded-full bg-ink ${running ? 'animate-pulse' : ''}`} />
                      {running ? 'Focus' : 'Focus · en pause'}
                    </>
                  ) : (
                    <>
                      <Coffee className="size-3" />
                      Pause
                    </>
                  )}
                </p>
                <p className="truncate text-sm font-medium">
                  {phase === 'focus' ? (task?.title ?? 'Tâche supprimée') : 'Respirez, étirez-vous'}
                </p>
              </div>

              <span className="text-xl font-semibold tabular-nums">{fmtClock(ms)}</span>

              <div className="flex gap-1.5">
                {phase === 'focus' ? (
                  <>
                    <button
                      onClick={running ? pause : resume}
                      aria-label={running ? 'Mettre en pause' : 'Reprendre'}
                      className={btn}
                    >
                      {running ? <Pause className="size-4" /> : <Play className="size-4" />}
                    </button>
                    <button onClick={finishTask} aria-label="Terminer la tâche" className={btn}>
                      <Check className="size-4" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      const id = taskId
                      stop()
                      start(id)
                    }}
                    aria-label="Nouveau focus"
                    className={btn}
                  >
                    <Play className="size-4" />
                  </button>
                )}
                <button onClick={stop} aria-label="Arrêter" className={btn}>
                  <Square className="size-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
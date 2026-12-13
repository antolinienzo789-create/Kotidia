import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useStore } from './store'

type Phase = 'focus' | 'break'

type FocusState = {
  taskId: string | null
  phase: Phase
  endsAt: number | null // horodatage de fin quand le minuteur tourne
  remaining: number | null // ms restantes quand il est en pause
  totalMs: number // durée totale de la phase en cours
  segmentStart: number | null // début du segment de focus en cours (pour le temps passé)
  focusMin: number
  breakMin: number
  start: (taskId: string) => void
  pause: () => void
  resume: () => void
  stop: () => void
  tick: () => void
  setFocusMin: (min: number) => void
}

// --- Son et notification -------------------------------------------------
let audio: AudioContext | null = null

function primeAudio() {
  try {
    audio = audio ?? new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
  } catch {
    /* son indisponible */
  }
}

function chime() {
  const ctx = audio
  if (!ctx) return
  const t0 = ctx.currentTime
  ;[880, 1175].forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const at = t0 + i * 0.22
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.4)
  })
}

function askNotifications() {
  if ('Notification' in window && Notification.permission === 'default') {
    void Notification.requestPermission()
  }
}

function alertUser(title: string, body: string) {
  chime()
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body })
    } catch {
      /* certains mobiles exigent un service worker */
    }
  }
}

// Ajoute le temps de focus écoulé à la tâche
function account(taskId: string | null, from: number | null, to: number) {
  if (!taskId || from == null) return
  const seconds = Math.round((to - from) / 1000)
  if (seconds > 0) useStore.getState().addSpent(taskId, seconds)
}

const IDLE = {
  taskId: null,
  phase: 'focus' as Phase,
  endsAt: null,
  remaining: null,
  segmentStart: null,
}

export const useFocus = create<FocusState>()(
  persist(
    (set, get) => ({
      ...IDLE,
      totalMs: 0,
      focusMin: 25,
      breakMin: 5,

      start: (taskId) => {
        const s = get()
        const now = Date.now()
        if (s.taskId && s.phase === 'focus') account(s.taskId, s.segmentStart, now)
        primeAudio()
        askNotifications()
        set({
          taskId,
          phase: 'focus',
          endsAt: now + s.focusMin * 60000,
          remaining: null,
          totalMs: s.focusMin * 60000,
          segmentStart: now,
        })
      },

      pause: () => {
        const s = get()
        if (!s.taskId || s.endsAt == null) return
        const now = Date.now()
        if (s.phase === 'focus') account(s.taskId, s.segmentStart, now)
        set({ remaining: Math.max(0, s.endsAt - now), endsAt: null, segmentStart: null })
      },

      resume: () => {
        const s = get()
        if (!s.taskId || s.remaining == null) return
        const now = Date.now()
        set({
          endsAt: now + s.remaining,
          remaining: null,
          segmentStart: s.phase === 'focus' ? now : null,
        })
      },

      stop: () => {
        const s = get()
        if (s.taskId && s.phase === 'focus' && s.endsAt != null) {
          account(s.taskId, s.segmentStart, Date.now())
        }
        set({ ...IDLE })
      },

      tick: () => {
        const s = get()
        const now = Date.now()
        if (!s.taskId || s.endsAt == null || now < s.endsAt) return
        if (s.phase === 'focus') {
          account(s.taskId, s.segmentStart, s.endsAt)
          set({
            phase: 'break',
            endsAt: now + s.breakMin * 60000,
            remaining: null,
            totalMs: s.breakMin * 60000,
            segmentStart: null,
          })
          alertUser('Focus terminé', `Prenez une pause de ${s.breakMin} min.`)
        } else {
          set({ ...IDLE })
          alertUser('Pause terminée', 'Prêt pour un nouveau focus ?')
        }
      },

      setFocusMin: (focusMin) => set({ focusMin }),
    }),
    { name: 'jourly-focus' },
  ),
)
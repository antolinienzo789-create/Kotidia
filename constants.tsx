import type { Option } from './components/Select'
import type { Priority, Repeat } from './store'
import { fmtMinutes } from './format'

export const PRIORITY: Record<Priority, { label: string; dot: string; rank: number }> = {
  high: { label: 'Haute', dot: 'bg-coral-500', rank: 0 },
  medium: { label: 'Moyenne', dot: 'bg-sun-500', rank: 1 },
  low: { label: 'Basse', dot: 'bg-slate-300', rank: 2 },
}

export const PRIORITY_OPTIONS: Option<Priority>[] = (Object.keys(PRIORITY) as Priority[]).map(
  (k) => ({
    value: k,
    label: PRIORITY[k].label,
    leading: <span className={`size-2 rounded-full ${PRIORITY[k].dot}`} />,
  }),
)

// Sans heure, puis de 06:00 à 23:30 par pas de 30 minutes
export const TIME_OPTIONS: Option<string>[] = [
  { value: '', label: 'Sans heure' },
  ...Array.from({ length: 36 }, (_, i) => {
    const m = 360 + i * 30
    const v = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
    return { value: v, label: v }
  }),
]

// Ajoute une heure personnalisée (ex. 14:20 saisie en texte) si elle n'est pas dans la liste
export const withTime = (value: string): Option<string>[] =>
  TIME_OPTIONS.some((o) => o.value === value)
    ? TIME_OPTIONS
    : [...TIME_OPTIONS, { value, label: value }].sort((a, b) => a.value.localeCompare(b.value))

export const DURATION_OPTIONS: Option<string>[] = [0, 15, 30, 45, 60, 90, 120, 180, 240].map(
  (m) => ({ value: String(m), label: m === 0 ? 'Sans durée' : fmtMinutes(m) }),
)

export const withDuration = (minutes: number): Option<string>[] =>
  DURATION_OPTIONS.some((o) => o.value === String(minutes))
    ? DURATION_OPTIONS
    : [...DURATION_OPTIONS, { value: String(minutes), label: fmtMinutes(minutes) }].sort(
        (a, b) => Number(a.value) - Number(b.value),
      )

export const REPEAT_OPTIONS: Option<Repeat>[] = [
  { value: 'none', label: 'Ne se répète pas' },
  { value: 'daily', label: 'Chaque jour' },
  { value: 'weekdays', label: 'En semaine' },
  { value: 'weekly', label: 'Chaque semaine' },
]

export const REPEAT_LABEL: Record<Repeat, string> = {
  none: '',
  daily: 'chaque jour',
  weekdays: 'en semaine',
  weekly: 'chaque semaine',
}

export const CAPACITY_OPTIONS: Option<string>[] = [240, 360, 420, 480, 540, 600].map((m) => ({
  value: String(m),
  label: fmtMinutes(m),
}))

export const FOCUS_OPTIONS: Option<string>[] = [15, 25, 45, 60].map((m) => ({
  value: String(m),
  label: `${m} min`,
}))
const pad = (n: number) => String(n).padStart(2, '0')

// 45 -> "45 min", 90 -> "1 h 30", 120 -> "2 h"
export function fmtMinutes(m: number) {
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} h ${pad(r)}` : `${h} h`
}

export function fmtSeconds(s: number) {
  return s < 60 ? '< 1 min' : fmtMinutes(Math.round(s / 60))
}

// Compte à rebours : 1500000 ms -> "25:00"
export function fmtClock(ms: number) {
  const total = Math.ceil(ms / 1000)
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

// "2026-12-14" -> "demain", "aujourd’hui" ou "lundi 14 décembre"
export function fmtDay(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.round((date.getTime() - today.getTime()) / 86400000)
  if (diff === 0) return 'aujourd’hui'
  if (diff === 1) return 'demain'
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}
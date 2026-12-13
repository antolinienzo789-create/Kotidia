export const toKey = (d: Date) => d.toLocaleDateString('sv-SE') // AAAA-MM-JJ, heure locale

export function lastDays(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return {
      key: toKey(d),
      label: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''),
      isToday: i === n - 1,
    }
  })
}

// Nombre de jours consécutifs (aujourd'hui ou hier compris)
export function streak(days: string[]) {
  const set = new Set(days)
  const d = new Date()
  if (!set.has(toKey(d))) d.setDate(d.getDate() - 1)
  let count = 0
  while (set.has(toKey(d))) {
    count++
    d.setDate(d.getDate() - 1)
  }
  return count
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Bonjour'
  if (h < 18) return 'Bon après-midi'
  return 'Bonsoir'
}
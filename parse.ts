import type { Priority, Repeat } from './store'

export type Parsed = {
  title: string
  priority: Priority | null
  time: string
  duration: number
  repeat: Repeat
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Comprend une phrase comme : "Appeler Paul 14h30 ~30min !haute chaque jour"
 *  - heure      : 14h30, 14h, 14:30, "à 9h"
 *  - durée      : ~30min, ~1h30, ~45, ou "45 min"
 *  - priorité   : !haute !moyenne !basse (ou !h !m !b)
 *  - répétition : chaque jour, en semaine, chaque semaine
 */
export function parseQuickAdd(input: string): Parsed {
  let text = ` ${input} `
  let priority: Priority | null = null
  let time = ''
  let duration = 0
  let repeat: Repeat = 'none'

  // Répétition
  const repeats: { re: RegExp; value: Repeat }[] = [
    { re: /\s(?:chaque jour|tous les jours|quotidien(?:ne)?)(?=\s)/i, value: 'daily' },
    { re: /\s(?:en semaine|jours ouvr[ée]s)(?=\s)/i, value: 'weekdays' },
    { re: /\s(?:chaque semaine|toutes les semaines|hebdo(?:madaire)?)(?=\s)/i, value: 'weekly' },
  ]
  for (const r of repeats) {
    if (r.re.test(text)) {
      repeat = r.value
      text = text.replace(r.re, ' ')
      break
    }
  }

  // Priorité
  const p = text.match(/\s!(haute|moyenne|basse|h|m|b)(?=\s)/i)
  if (p) {
    const k = p[1].toLowerCase()[0]
    priority = k === 'h' ? 'high' : k === 'm' ? 'medium' : 'low'
    text = text.replace(p[0], ' ')
  }

  // Durée
  const hm = text.match(/\s~\s?(\d{1,2})\s?h\s?(\d{1,2})?(?=\s)/i)
  const mn = text.match(/\s~\s?(\d{1,3})\s?(?:min|mn)?(?=\s)/i)
  const bare = text.match(/\s(\d{1,3})\s?(?:min|mn)(?=\s)/i)
  if (hm) {
    duration = Number(hm[1]) * 60 + Number(hm[2] ?? 0)
    text = text.replace(hm[0], ' ')
  } else if (mn) {
    duration = Number(mn[1])
    text = text.replace(mn[0], ' ')
  } else if (bare) {
    duration = Number(bare[1])
    text = text.replace(bare[0], ' ')
  }
  duration = Math.min(duration, 600)

  // Heure
  const t = text.match(/\s(?:à\s+)?([01]?\d|2[0-3])\s?[h:]\s?([0-5]\d)?(?=\s)/i)
  if (t) {
    time = `${pad(Number(t[1]))}:${pad(Number(t[2] ?? 0))}`
    text = text.replace(t[0], ' ')
  }

  return { title: text.replace(/\s+/g, ' ').trim(), priority, time, duration, repeat }
}
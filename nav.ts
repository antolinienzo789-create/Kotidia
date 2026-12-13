import { CalendarDays, ListChecks, Repeat, StickyNote, Sun } from 'lucide-react'

export const NAV = [
  { id: 'today', label: "Aujourd'hui", icon: Sun },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'tasks', label: 'Tâches', icon: ListChecks },
  { id: 'habits', label: 'Habitudes', icon: Repeat },
  { id: 'notes', label: 'Notes', icon: StickyNote },
] as const

export type PageId = (typeof NAV)[number]['id']
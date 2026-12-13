import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Priority = 'low' | 'medium' | 'high'
export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly'
export type Subtask = { id: string; title: string; done: boolean }
export type Task = {
  id: string
  title: string
  done: boolean
  priority: Priority
  due: string
  time: string // '' = sans heure, sinon 'HH:MM'
  duration: number // minutes, 0 = non définie
  repeat: Repeat
  spent: number // secondes de focus cumulées
  doneAt: number | null // horodatage de fin
  spawnedId: string | null // prochaine occurrence générée (récurrence)
  subtasks: Subtask[]
}
export type Habit = { id: string; name: string; days: string[] }

export type NewTask = {
  title: string
  priority: Priority
  time?: string
  duration?: number
  repeat?: Repeat
}

const toKey = (d: Date) => d.toLocaleDateString('sv-SE') // AAAA-MM-JJ, heure locale
export const todayKey = () => toKey(new Date())

const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Prochaine date d'une tâche récurrente (jamais dans le passé)
const nextDue = (due: string, repeat: Repeat) => {
  const today = todayKey()
  const d = parseKey(due < today ? today : due)
  do {
    d.setDate(d.getDate() + (repeat === 'weekly' ? 7 : 1))
  } while (repeat === 'weekdays' && (d.getDay() === 0 || d.getDay() === 6))
  return toKey(d)
}

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

const DEFAULT_HABITS: Habit[] = [
  { id: 'h1', name: 'Boire 2 L d’eau', days: [] },
  { id: 'h2', name: 'Marcher 20 min', days: [] },
  { id: 'h3', name: 'Lire 10 pages', days: [] },
]

type State = {
  tasks: Task[]
  habits: Habit[]
  capacity: number // minutes de travail par jour
  focusLog: Record<string, number> // secondes de focus par jour
  addTask: (input: NewTask) => void
  updateTask: (
    id: string,
    patch: Partial<Pick<Task, 'title' | 'priority' | 'time' | 'duration' | 'repeat'>>,
  ) => void
  toggleTask: (id: string) => void
  removeTask: (id: string) => void
  restoreTask: (task: Task, index: number) => void
  restoreTasks: (tasks: Task[]) => void
  clearDone: (day: string) => void
  carryOver: (day: string) => void
  addSpent: (id: string, seconds: number) => void
  setCapacity: (minutes: number) => void
  addSubtask: (taskId: string, title: string) => void
  toggleSubtask: (taskId: string, subId: string) => void
  removeSubtask: (taskId: string, subId: string) => void
  addHabit: (name: string) => void
  renameHabit: (id: string, name: string) => void
  removeHabit: (id: string) => void
  restoreHabit: (habit: Habit, index: number) => void
  toggleHabit: (id: string, day?: string) => void
}

const patchTask = (id: string, fn: (t: Task) => Task) => (s: State) => ({
  tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)),
})

const insertAt = <T>(list: T[], item: T, index: number) => {
  const copy = [...list]
  copy.splice(Math.min(Math.max(index, 0), copy.length), 0, item)
  return copy
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      tasks: [],
      habits: DEFAULT_HABITS,
      capacity: 480,
      focusLog: {},

      addTask: ({ title, priority, time = '', duration = 0, repeat = 'none' }) =>
        set((s) => ({
          tasks: [
            {
              id: uid(),
              title,
              done: false,
              priority,
              due: todayKey(),
              time,
              duration,
              repeat,
              spent: 0,
              doneAt: null,
              spawnedId: null,
              subtasks: [],
            },
            ...s.tasks,
          ],
        })),

      updateTask: (id, patch) => set(patchTask(id, (t) => ({ ...t, ...patch }))),

      toggleTask: (id) =>
        set((s) => {
          const task = s.tasks.find((t) => t.id === id)
          if (!task) return {}
          const nowDone = !task.done
          let tasks = s.tasks.map((t) =>
            t.id === id ? { ...t, done: nowDone, doneAt: nowDone ? Date.now() : null } : t,
          )

          if (nowDone && task.repeat !== 'none' && !task.spawnedId) {
            // Tâche récurrente terminée : on crée la prochaine occurrence
            const next: Task = {
              ...task,
              id: uid(),
              done: false,
              doneAt: null,
              due: nextDue(task.due, task.repeat),
              spent: 0,
              spawnedId: null,
              subtasks: task.subtasks.map((x) => ({ ...x, id: uid(), done: false })),
            }
            tasks = [next, ...tasks.map((t) => (t.id === id ? { ...t, spawnedId: next.id } : t))]
          } else if (!nowDone && task.spawnedId) {
            // Tâche rouverte : on retire l'occurrence générée si elle n'a pas été touchée
            const spawned = tasks.find((t) => t.id === task.spawnedId)
            if (spawned && !spawned.done) tasks = tasks.filter((t) => t.id !== task.spawnedId)
            tasks = tasks.map((t) => (t.id === id ? { ...t, spawnedId: null } : t))
          }
          return { tasks }
        }),

      removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      restoreTask: (task, index) => set((s) => ({ tasks: insertAt(s.tasks, task, index) })),
      restoreTasks: (list) => set((s) => ({ tasks: [...s.tasks, ...list] })),
      clearDone: (day) =>
        set((s) => ({ tasks: s.tasks.filter((t) => !(t.done && t.due === day)) })),
      carryOver: (day) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (!t.done && t.due < day ? { ...t, due: day } : t)),
        })),

      addSpent: (id, seconds) =>
        set((s) => {
          const day = todayKey()
          return {
            tasks: s.tasks.map((t) => (t.id === id ? { ...t, spent: t.spent + seconds } : t)),
            focusLog: { ...s.focusLog, [day]: (s.focusLog[day] ?? 0) + seconds },
          }
        }),
      setCapacity: (minutes) => set({ capacity: minutes }),

      addSubtask: (taskId, title) =>
        set(
          patchTask(taskId, (t) => ({
            ...t,
            subtasks: [...t.subtasks, { id: uid(), title, done: false }],
          })),
        ),
      toggleSubtask: (taskId, subId) =>
        set(
          patchTask(taskId, (t) => ({
            ...t,
            subtasks: t.subtasks.map((x) => (x.id === subId ? { ...x, done: !x.done } : x)),
          })),
        ),
      removeSubtask: (taskId, subId) =>
        set(
          patchTask(taskId, (t) => ({
            ...t,
            subtasks: t.subtasks.filter((x) => x.id !== subId),
          })),
        ),

      addHabit: (name) =>
        set((s) => ({ habits: [...s.habits, { id: uid(), name, days: [] }] })),
      renameHabit: (id, name) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, name } : h)) })),
      removeHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
      restoreHabit: (habit, index) =>
        set((s) => ({ habits: insertAt(s.habits, habit, index) })),
      toggleHabit: (id, day = todayKey()) =>
        set((s) => ({
          habits: s.habits.map((h) =>
            h.id !== id
              ? h
              : {
                  ...h,
                  days: h.days.includes(day) ? h.days.filter((d) => d !== day) : [...h.days, day],
                },
          ),
        })),
    }),
    {
      name: 'jourly-data',
      version: 3,
      // Conserve les données des versions précédentes
      migrate: (persisted) => {
        const s = (persisted ?? {}) as Partial<State>
        return {
          ...s,
          tasks: (s.tasks ?? []).map((t) => ({
            ...t,
            time: t.time ?? '',
            subtasks: t.subtasks ?? [],
            duration: t.duration ?? 0,
            repeat: t.repeat ?? 'none',
            spent: t.spent ?? 0,
            doneAt: t.doneAt ?? null,
            spawnedId: t.spawnedId ?? null,
          })),
          habits: s.habits ?? DEFAULT_HABITS,
          capacity: s.capacity ?? 480,
          focusLog: s.focusLog ?? {},
        } as unknown as State
      },
    },
  ),
)
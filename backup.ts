import { useStore, todayKey, type Habit, type Repeat, type Priority, type Subtask, type Task } from './store'

export type BackupData = {
  tasks: Task[]
  habits: Habit[]
  capacity: number
  focusLog: Record<string, number>
}

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback)
const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback

function normSubtask(x: unknown): Subtask | null {
  const o = obj(x)
  if (!o) return null
  const id = str(o.id)
  const title = str(o.title)
  return id && title ? { id, title, done: o.done === true } : null
}

function normTask(x: unknown): Task | null {
  const o = obj(x)
  if (!o) return null
  const id = str(o.id)
  const title = str(o.title)
  if (!id || !title) return null
  return {
    id,
    title,
    done: o.done === true,
    priority: pick<Priority>(o.priority, ['high', 'medium', 'low'], 'medium'),
    due: str(o.due, todayKey()),
    time: str(o.time),
    duration: num(o.duration),
    repeat: pick<Repeat>(o.repeat, ['none', 'daily', 'weekdays', 'weekly'], 'none'),
    spent: num(o.spent),
    doneAt: typeof o.doneAt === 'number' ? o.doneAt : null,
    spawnedId: typeof o.spawnedId === 'string' ? o.spawnedId : null,
    subtasks: Array.isArray(o.subtasks)
      ? o.subtasks.map(normSubtask).filter((s): s is Subtask => s !== null)
      : [],
  }
}

function normHabit(x: unknown): Habit | null {
  const o = obj(x)
  if (!o) return null
  const id = str(o.id)
  const name = str(o.name)
  if (!id || !name) return null
  return {
    id,
    name,
    days: Array.isArray(o.days) ? o.days.filter((d): d is string => typeof d === 'string') : [],
  }
}

// Données actuelles (sert aussi à annuler un import)
export function snapshot(): BackupData {
  const { tasks, habits, capacity, focusLog } = useStore.getState()
  return { tasks, habits, capacity, focusLog }
}

export function restore(data: BackupData) {
  useStore.setState(data)
}

export function exportBackup() {
  const payload = {
    app: 'kotidia',
    version: 3,
    exportedAt: new Date().toISOString(),
    data: snapshot(),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `kotidia-sauvegarde-${todayKey()}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Lit et vérifie un fichier de sauvegarde. Renvoie null s'il est invalide.
export async function readBackup(file: File): Promise<BackupData | null> {
  try {
    const root = obj(JSON.parse(await file.text()))
    const data = obj(root?.data)
    if (!root || (root.app !== 'kotidia' && root.app !== 'jourly') || !data) return null
    if (!Array.isArray(data.tasks) || !Array.isArray(data.habits)) return null

    const log: Record<string, number> = {}
    for (const [day, value] of Object.entries(obj(data.focusLog) ?? {})) {
      if (typeof value === 'number' && Number.isFinite(value)) log[day] = value
    }

    return {
      tasks: data.tasks.map(normTask).filter((t): t is Task => t !== null),
      habits: data.habits.map(normHabit).filter((h): h is Habit => h !== null),
      capacity: num(data.capacity, 480) || 480,
      focusLog: log,
    }
  } catch {
    return null
  }
}
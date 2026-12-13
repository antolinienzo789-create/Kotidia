import { create } from 'zustand'

type UiState = {
  newTaskTick: number
  requestNewTask: () => void
}

// Permet à la barre latérale de demander « nouvelle tâche » à la page Aujourd'hui
export const useUi = create<UiState>()((set) => ({
  newTaskTick: 0,
  requestNewTask: () => set((s) => ({ newTaskTick: s.newTaskTick + 1 })),
}))
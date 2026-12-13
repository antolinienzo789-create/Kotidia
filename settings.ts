import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type SettingsState = {
  name: string
  setName: (name: string) => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      name: '',
      setName: (name) => set({ name }),
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'jourly-settings' },
  ),
)
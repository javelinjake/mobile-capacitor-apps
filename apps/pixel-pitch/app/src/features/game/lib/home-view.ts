import { create } from 'zustand'

/** Whether the To do list is opened out. Kept while the app is open, so Back from one of its jobs finds it as it was. */
export const useHomeView = create<{ allTodos: boolean, setAllTodos: (allTodos: boolean) => void }>(set => ({
  allTodos: false,
  setAllTodos: allTodos => set({ allTodos }),
}))

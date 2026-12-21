import { create } from 'zustand'

/** How this phone steers the tray: by tilting, or with two thumb buttons. Chosen before the bus pulls away. */
export type TeaControls = 'tilt' | 'thumbs'

export const useTeaControls = create<{ controls: TeaControls, setControls: (controls: TeaControls) => void }>(set => ({
  controls: 'thumbs',
  setControls: controls => set({ controls }),
}))

import type { CarDocument, CommandResult, EditCommand, History, Yaw } from '@ld/brick-car-core'
import type { SaveState } from '@/lib/autosave'
import { commit, createHistory, DEFAULT_COLOUR, perform, redo, undo } from '@ld/brick-car-core'
import { create } from 'zustand'
import { idRandom } from '@/lib/ids'

export type { SaveState }

export interface Issue {
  message: string
  instanceId?: string
}

interface EditorState {
  history: History | null
  selection: string[]
  /** The part chosen in the tray, waiting to be placed. */
  chosen: string | null
  colour: string
  yaw: Yaw
  mirror: boolean
  focus: number
  category: string
  saveState: SaveState
  issue: Issue | null
  load: (car: CarDocument) => void
  run: (command: EditCommand) => CommandResult | null
  replaceWithoutHistory: (car: CarDocument) => void
  undo: () => void
  redo: () => void
  select: (ids: string[]) => void
  choose: (defId: string | null) => void
  setColour: (colour: string) => void
  rotatePending: () => void
  setMirror: (on: boolean) => void
  setFocus: (index: number) => void
  setCategory: (category: string) => void
  setSaveState: (state: SaveState) => void
  clearIssue: () => void
}

export const useEditor = create<EditorState>((set, get) => ({
  history: null,
  selection: [],
  chosen: null,
  colour: DEFAULT_COLOUR,
  yaw: 0,
  mirror: false,
  focus: 0,
  category: 'brick',
  saveState: 'saved',
  issue: null,
  load: car => set({ history: createHistory(car), selection: [], chosen: null, focus: 0, saveState: 'saved', issue: null }),
  run(command) {
    const history = get().history
    if (!history)
      return null
    const { history: next, result } = perform(history, command, { now: Date.now(), random: idRandom })
    if (!result.ok) {
      const first = result.errors[0]
      set({ issue: first ? { message: first.message, instanceId: first.instanceId } : null })
      return result
    }
    // Selection keeps only parts that still exist; a placed part becomes the selection so it can be painted or turned.
    const alive = new Set(next.present.instances.map(instance => instance.id))
    const selection = command.type === 'place' || command.type === 'duplicate'
      ? result.created
      : get().selection.filter(id => alive.has(id))
    set({ history: next, selection: command.type === 'place' ? [] : selection, issue: null, saveState: 'saving', focus: 0 })
    return result
  },
  replaceWithoutHistory(car) {
    const history = get().history
    if (history)
      set({ history: { ...history, present: car } })
  },
  undo() {
    const history = get().history
    if (history && history.past.length > 0)
      set({ history: undo(history), selection: [], issue: null, saveState: 'saving' })
  },
  redo() {
    const history = get().history
    if (history && history.future.length > 0)
      set({ history: redo(history), selection: [], issue: null, saveState: 'saving' })
  },
  select: ids => set({ selection: ids, chosen: ids.length > 0 ? null : get().chosen }),
  choose: defId => set({ chosen: defId, selection: [], focus: 0, yaw: 0, issue: null }),
  setColour: colour => set({ colour }),
  rotatePending: () => set({ yaw: ((get().yaw + 1) % 4) as Yaw, focus: 0 }),
  setMirror: mirror => set({ mirror }),
  setFocus: focus => set({ focus }),
  setCategory: category => set({ category }),
  setSaveState: saveState => set({ saveState }),
  clearIssue: () => set({ issue: null }),
}))

export { commit }

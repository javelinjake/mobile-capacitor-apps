import type { CarDocument, CommandResult, EditCommand, History, PlacementSide, Yaw } from '@ld/brick-car-core'
import type { SaveState } from '@/lib/autosave'
import { commit, contactPoint, createHistory, DEFAULT_COLOUR, getDefinition, perform, redo, undo } from '@ld/brick-car-core'
import { create } from 'zustand'
import { idRandom } from '@/lib/ids'

export type { SaveState }

export interface Issue {
  message: string
  instanceId?: string
}

/** Where on the car the piece being placed is wanted, in studs and plates. */
export type AimPoint = readonly [number, number, number]

/** Pieces that nearly always come in twos, so the other side is filled in with them unless the player says not to. */
const COMES_IN_PAIRS = new Set(['wheel', 'mount', 'mudguard', 'mirror', 'headlight', 'wing_left', 'wing_right', 'wedge_left', 'wedge_right'])

interface EditorState {
  history: History | null
  selection: string[]
  /** The part chosen in the tray, waiting to be placed. */
  chosen: string | null
  colour: string
  yaw: Yaw
  mirror: boolean
  /** On top, underneath, or whichever suits the piece. */
  side: PlacementSide | null
  /**
   * What the player last pointed at. `auto` is a sensible first spot, chosen for them; null hides the piece, so one
   * just placed is not mistaken for two.
   */
  aim: AimPoint | 'auto' | null
  /** Where the last piece went, so an arrow button carries on from there. */
  lastAim: AimPoint | null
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
  aimAt: (point: AimPoint) => void
  setSide: (side: PlacementSide) => void
  /** Takes a placed piece (or a matching pair) off the car and holds it, ready to go somewhere else. */
  pickUp: (ids: string[]) => void
  setColour: (colour: string) => void
  rotatePending: () => void
  setMirror: (on: boolean) => void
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
  side: null,
  aim: null,
  lastAim: null,
  category: 'quick',
  saveState: 'saved',
  issue: null,
  load: car => set({ history: createHistory(car), selection: [], chosen: null, side: null, aim: null, lastAim: null, saveState: 'saved', issue: null }),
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
    set({ history: next, selection: command.type === 'place' ? [] : selection, issue: null, saveState: 'saving' })
    if (command.type === 'place') {
      // Wheels go straight on to the next bare axle; any other piece waits to be pointed somewhere.
      const { aim, lastAim } = get()
      set({ aim: getDefinition(command.defId)?.wheel ? 'auto' : null, lastAim: Array.isArray(aim) ? aim as unknown as AimPoint : lastAim })
    }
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
  choose: defId => set({
    chosen: defId,
    selection: [],
    yaw: 0,
    side: null,
    aim: defId ? 'auto' : null,
    lastAim: null,
    mirror: COMES_IN_PAIRS.has(getDefinition(defId ?? '')?.shape ?? ''),
    issue: null,
  }),
  aimAt: point => set({ aim: point, issue: null }),
  setSide: side => set({ side, aim: 'auto', issue: null }),
  pickUp(ids) {
    const car = get().history?.present
    const piece = car?.instances.find(instance => instance.id === ids[0])
    const definition = piece && getDefinition(piece.defId)
    if (!piece || !definition)
      return
    get().run({ type: 'remove', ids })
    get().choose(piece.defId)
    set({ colour: piece.colour, yaw: piece.yaw, mirror: ids.length === 2, aim: contactPoint(definition, { pos: piece.pos, yaw: piece.yaw, side: definition.wheel ? 'axle' : 'top' }) })
  },
  setColour: colour => set({ colour }),
  rotatePending: () => set({ yaw: ((get().yaw + 1) % 4) as Yaw }),
  setMirror: mirror => set({ mirror }),
  setCategory: category => set({ category }),
  setSaveState: saveState => set({ saveState }),
  clearIssue: () => set({ issue: null }),
}))

export { commit }

import type { TrackId } from '@ld/one-lap-core'
import { createDeviceStore } from '@/lib/platform/device-store'

/** How many laps this phone has finished on each track. Nobody else is told, and it does not matter if it is lost. */
const useStore = createDeviceStore<{ laps: Record<string, number> }>('laps', () => ({ laps: {} }))

export const lapsDriven = (track: TrackId) => useStore.getState().laps[track] ?? 0
export const useLapsDriven = (track: TrackId | undefined) => useStore(state => (track ? state.laps[track] ?? 0 : 0))

export function countLap(track: TrackId) {
  useStore.setState(({ laps }) => ({ laps: { ...laps, [track]: (laps[track] ?? 0) + 1 } }))
}

export const forgetLaps = () => useStore.setState({ laps: {} })

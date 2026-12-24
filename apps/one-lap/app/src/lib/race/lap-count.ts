import { createDeviceStore } from '@/lib/platform/device-store'

/** How many laps this phone has finished on each day's track. Nobody else is told, and it does not matter if it is lost. */
const useStore = createDeviceStore<{ laps: Record<string, number> }>('laps', () => ({ laps: {} }))

export const lapsDriven = (day: string) => useStore.getState().laps[day] ?? 0
export const useLapsDriven = (day: string | undefined) => useStore(state => (day ? state.laps[day] ?? 0 : 0))

export function countLap(day: string) {
  useStore.setState(({ laps }) => ({ laps: { ...laps, [day]: (laps[day] ?? 0) + 1 } }))
}

export const forgetLaps = () => useStore.setState({ laps: {} })

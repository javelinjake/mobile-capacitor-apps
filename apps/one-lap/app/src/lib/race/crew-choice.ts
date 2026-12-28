import type { Crew } from '@ld/one-lap-core'
import { createDeviceStore } from '@/lib/platform/device-store'

const useStore = createDeviceStore<{ crewId: string | null }>('crew', () => ({ crewId: null }))

export const chooseCrew = (crewId: string) => useStore.setState({ crewId })

/** The group whose tables are on show: the one looked at last, or the only one. Null for somebody with no group. */
export function useChosenCrew(crews: readonly Crew[]): Crew | null {
  const { crewId } = useStore()
  return crews.find(crew => crew.id === crewId) ?? crews[0] ?? null
}

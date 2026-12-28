import type { ColourId, Pace, RaceLap, SharedResponse, SteerChange, TrackId } from '@ld/one-lap-core'
import { createDeviceStore } from '@/lib/platform/device-store'

/** Somebody who sent you their lap. They need not be in any of your groups, so their ghost is kept here for the day. */
export interface Sender {
  track: TrackId
  name: string
  colour: ColourId
  pace: Pace
  steps: number
  changes: SteerChange[]
}

/** The id a sender's lap goes under in your tables. */
export const SENDER_ID = 'sender'

const useStore = createDeviceStore<{ rival: { track: TrackId, userId: string } | null, sender: Sender | null }>('rival', () => ({ rival: null, sender: null }))

/** Picks whose ghost to race on one track, and to be told how far up or down on. */
export const chooseRival = (track: TrackId, userId: string) => useStore.setState({ rival: { track, userId } })
export const forgetRivals = () => useStore.setState({ rival: null, sender: null })

export const useRival = (track: TrackId | undefined) => useStore(state => (state.rival && state.rival.track === track ? state.rival.userId : null))
export const useSender = (track: TrackId | undefined) => useStore(state => (state.sender && state.sender.track === track ? state.sender : null))

/** Keeps the lap a link opened, and races it. */
export function raceSender({ driver, day, pace, steps, changes }: SharedResponse) {
  if (!changes)
    return
  useStore.setState({ sender: { track: day, name: driver.name ?? 'A mate', colour: driver.colour, pace, steps, changes }, rival: { track: day, userId: SENDER_ID } })
}

export const senderLap = ({ pace, steps, changes }: Sender): RaceLap => ({ userId: SENDER_ID, pace, steps, changes, setAt: new Date(0).toISOString(), isLate: false, isAfter: false })

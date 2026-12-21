import type { RoomService } from './types'

/**
 * The room service. Mock mode (development, tests, the offline playtest build) loads the practice room, which runs
 * the same rules in the browser with the questions and their answers. A live build never bundles it, so no answer is
 * on a phone before the server reveals it.
 */
let service: Promise<RoomService> | null = null

export function roomService(): Promise<RoomService> {
  service ??= import.meta.env.VITE_DATA_MODE === 'live'
    ? import('./live').then(module => module.liveRoomService)
    : import('./mock/mock-service').then(module => module.mockRoomService)
  return service
}

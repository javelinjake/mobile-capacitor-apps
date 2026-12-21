import { DEFAULT_CONFIG, isRoomCode } from '@ld/roomsnug-core'
import { preferenceStorage } from '@/lib/platform/storage'

/**
 * What this device remembers about rooms: a random device id (only its hash ever leaves the server's memory, for
 * bans), the name last typed, and for each room the seat it holds. A seat is a player id and a reconnect token for
 * one short-lived room. It is not a sign-in: guests have no account. Everything is inside try/catch, because private
 * browsing can refuse storage and the game must still work for that visit.
 */
export interface Seat {
  playerId: string
  reconnectToken: string
  joinToken: string
}

/** A seat as kept, with when this device kept it (its own clock: only ever compared with itself, to tidy up). */
interface KeptSeat extends Seat {
  savedAt: number
}

/** No room lasts longer than this, so a seat kept longer ago is of no use and is let go. */
const SEAT_LIFE_MS = DEFAULT_CONFIG.room.maxLifeMs

const memory = new Map<string, string>()

async function read(key: string): Promise<string | null> {
  try {
    return (await preferenceStorage.get(key)) ?? memory.get(key) ?? null
  }
  catch {
    return memory.get(key) ?? null
  }
}

async function write(key: string, value: string | null) {
  if (value === null)
    memory.delete(key)
  else
    memory.set(key, value)
  try {
    if (value === null)
      await preferenceStorage.remove(key)
    else
      await preferenceStorage.set(key, value)
  }
  catch {
    // Kept in memory for this visit.
  }
}

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function deviceId(): Promise<string> {
  const saved = await read('device')
  if (saved)
    return saved
  const fresh = randomHex(16)
  await write('device', fresh)
  return fresh
}

/** Every seat this device holds, by room code, in one entry, so the old ones can be found and let go. */
async function readSeats(): Promise<Record<string, KeptSeat>> {
  try {
    const seats = JSON.parse((await read('seats')) ?? '{}') as unknown
    return seats && typeof seats === 'object' && !Array.isArray(seats) ? seats as Record<string, KeptSeat> : {}
  }
  catch {
    return {}
  }
}

/** Writes the seats back, without any whose room must have ended by now. */
async function writeSeats(seats: Record<string, KeptSeat>) {
  const now = Date.now()
  const kept = Object.entries(seats).filter(([, seat]) => now - seat.savedAt < SEAT_LIFE_MS)
  await write('seats', kept.length > 0 ? JSON.stringify(Object.fromEntries(kept)) : null)
}

export async function loadSeat(code: string): Promise<Seat | null> {
  if (!isRoomCode(code, DEFAULT_CONFIG))
    return null
  const seat = (await readSeats())[code]
  return seat && typeof seat.playerId === 'string' && typeof seat.reconnectToken === 'string' && typeof seat.joinToken === 'string'
    ? { playerId: seat.playerId, reconnectToken: seat.reconnectToken, joinToken: seat.joinToken }
    : null
}

export async function saveSeat(code: string, seat: Seat) {
  await writeSeats({ ...(await readSeats()), [code]: { ...seat, savedAt: Date.now() } })
}

export async function forgetSeat(code: string) {
  const { [code]: _gone, ...others } = await readSeats()
  await writeSeats(others)
}

export const loadName = () => read('name')
export const saveName = (name: string) => write('name', name)

/** What the host chose last time for a game's settings, so the same room is one tap from starting again. */
export interface HostOptions {
  category: string
  pace: 'manual' | 'quick'
  extraTime: boolean
  /** Get in the Picture: someone takes each photo in turn, or a phone on a self-timer and everyone poses. */
  camera: 'turns' | 'timer'
}

export const DEFAULT_HOST_OPTIONS: HostOptions = { category: 'mixed', pace: 'manual', extraTime: false, camera: 'turns' }

export async function loadHostOptions(): Promise<HostOptions> {
  try {
    const saved = JSON.parse((await read('host-options')) ?? 'null') as Partial<HostOptions> | null
    return {
      category: typeof saved?.category === 'string' ? saved.category : DEFAULT_HOST_OPTIONS.category,
      pace: saved?.pace === 'quick' ? 'quick' : 'manual',
      extraTime: saved?.extraTime === true,
      camera: saved?.camera === 'timer' ? 'timer' : 'turns',
    }
  }
  catch {
    return DEFAULT_HOST_OPTIONS
  }
}

export const saveHostOptions = (options: HostOptions) => write('host-options', JSON.stringify(options))

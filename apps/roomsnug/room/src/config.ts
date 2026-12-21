import type { LimiterConfig } from './limiter'

/**
 * Every number the room server uses that is not a game rule (those are in core's config). One object, so a change
 * of policy is a change here and nowhere else.
 */
export interface ServerConfig {
  codes: {
    /** How many codes to try before giving up. With 3.2 million codes a clash is rare; this only stops a loop. */
    maxTries: number
    /**
     * Letter runs a code must not contain. Codes have no vowels, so these are the consonants of words nobody wants
     * to read out to a room.
     */
    blocklist: readonly string[]
  }
  /**
   * Failed lookups of a room code, per IP address. This is the guard against guessing codes. Rooms made are counted
   * with the same numbers (and apart from lookups), so nobody can fill the code space from one address.
   */
  lookups: LimiterConfig
  room: {
    /** Sockets one room accepts: a full room of players (core's `room.maxPlayers`), their second tabs and a few big screens. */
    maxSockets: number
    /**
     * How long a new socket has to say hello before it is closed. The app says hello as soon as the socket opens; the
     * server's ban check waits at most `api.timeoutMs`. A socket whose hello was refused (room full, banned) is closed
     * at the same time, so one that never goes away cannot hold a place.
     */
    helloDeadlineMs: number
    /**
     * Sockets that may wait to say hello at once. A new one past this closes the one that has waited longest. Enough
     * for a full room to come back at the same moment after the wifi drops.
     */
    maxUnnamedSockets: number
    /** Big screens one room shows to. Nobody sees them in the room, so the host could not remove one that hogs space. */
    maxSpectatorSockets: number
    /** How many times one socket may send `hello` before it is closed. Each costs a hash and a ban check. */
    hellosPerSocket: number
    /** An alarm is never set closer than this, so a mistake in the rules cannot spin the object. */
    alarmFloorMs: number
    /** The saved room is split into parts of this many characters: one stored value has a size limit. */
    snapshotPartChars: number
  }
  api: {
    /** How long to wait for the api before carrying on without it. */
    timeoutMs: number
  }
}

export const SERVER: ServerConfig = {
  codes: {
    maxTries: 12,
    blocklist: [
      'FCK',
      'FKN',
      'FKR',
      'SHT',
      'CNT',
      'KNT',
      'DCK',
      'CCK',
      'PSS',
      'TWT',
      'WNK',
      'BTCH',
      'SLT',
      'WHR',
      'TTS',
      'PRN',
      'RPST',
      'NGR',
      'NGG',
      'FGT',
      'FGG',
      'KKK',
      'NZ',
      'HTLR',
      'JZZ',
      'RTRD',
      'SPZ',
      'KLL',
      'JHD',
      'PDF',
    ],
  },
  lookups: {
    maxFailures: 10,
    windowMs: 60_000,
    blockMs: 60_000,
    blockGrowth: 2,
    maxBlockMs: 15 * 60_000,
    forgetAfterMs: 60 * 60_000,
    busyRetryMs: 1_000,
  },
  room: {
    maxSockets: 40,
    helloDeadlineMs: 15_000,
    maxUnnamedSockets: 16,
    maxSpectatorSockets: 4,
    hellosPerSocket: 10,
    alarmFloorMs: 50,
    snapshotPartChars: 256 * 1024,
  },
  api: {
    timeoutMs: 3_000,
  },
}

/** The keepalive: the phone sends this text and the platform answers it without waking the room. */
export const KEEPALIVE = 'ka'

/**
 * Why the server closed a socket. 4000 and up are an application's own codes. The app treats 4004 as "this room is
 * gone for good" and stops trying to reconnect, so the two must change together.
 */
export const CLOSE = {
  kicked: 4001,
  tooManyHellos: 4003,
  roomEnded: 4004,
  /** It did not say hello in time, or was the longest waiting when too many were. The app reconnects. */
  noHello: 4008,
} as const

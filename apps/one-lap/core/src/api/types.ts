import type { ColourId } from '../garage/colours'
import type { Season } from '../season/seasons'
import type { StarTimes } from '../stars/star-times'
import type { WeekRow } from '../table/week-table'
import type { Feel } from '../track/kinds'
import type { Pace, Point, QuickLaps, SteerChange, TrackId } from '../types'

// What the server and the app say to each other. Every answer carries `now`, the server's clock.

/** Somebody in one of your groups, or you. */
export interface Driver {
  id: string
  /** Null until they have given one. Everyone in a group has. */
  name: string | null
  colour: ColourId
}

export interface Me extends Driver {
  /** The ids of the seasons they have bought. */
  seasons: string[]
}

/** Somebody's best lap of one track. Its steering is all a ghost needs. */
export interface RaceLap {
  userId: string
  pace: Pace
  steps: number
  changes: SteerChange[]
  setAt: string
  /** It could not be sent before midnight. It still counts. */
  isLate: boolean
  /** Driven once the day was over, on a season's track. Only ever your own, and in no table. */
  isAfter: boolean
}

export interface Crew {
  id: string
  name: string
  /** What the link and the thing you read out both carry. */
  code: string
  members: Array<{ userId: string, since: string }>
  /** Last week's winners, who wear the gold wing this week. */
  winners: string[]
}

/** Everyone you can see and what they did on one track. */
export interface TrackTable {
  me: Me
  drivers: Driver[]
  crews: Crew[]
  laps: RaceLap[]
}

export interface SentTrack {
  id: TrackId
  name: string
  feel: Feel
  points: Point[]
  /** What the pace car drives, slowed to a star's time. */
  quick: QuickLaps
  /** The times to beat, as the server has them. */
  stars: Record<Pace, StarTimes>
}

export interface TodayResponse extends TrackTable {
  now: number
  day: string
  closesAt: number
  /** Null only if nobody has made a track for today. */
  track: SentTrack | null
}

/** One level, or one track from a season you own. */
export interface TrackResponse extends TrackTable {
  now: number
  track: SentTrack
}

export interface LapResponse extends TrackTable {
  now: number
  track: TrackId
  /** The server's own time for it. */
  steps: number
  /** False when they had already gone quicker. */
  isKept: boolean
  isLate: boolean
}

export interface PastTrack {
  day: string
  name: string
  /** A smaller drawing of it, too rough to drive on. */
  map: Point[]
  /** Your best lap, or null for one you have not driven. */
  steps: number | null
  stars: StarTimes
}

export interface PastResponse {
  now: number
  season: Season
  isOwned: boolean
  /** This season, and any others they bought. */
  seasons: Season[]
  /** Finished days, newest first. */
  tracks: PastTrack[]
}

/** One track of a cup, as the list shows it. */
export interface SentLevel {
  id: TrackId
  name: string
  /** A smaller drawing of it, too rough to drive on. */
  map: Point[]
  stars: Record<Pace, StarTimes>
  /** Your best lap at each pace, in steps. Null for none. */
  mine: Record<Pace, number | null>
  /** Who else in your groups has driven it, quickest first. */
  mates: string[]
}

export interface LevelsResponse {
  now: number
  me: Me
  drivers: Driver[]
  crews: Crew[]
  /** All of them, in order. Which are open follows from your laps: `isLevelOpen`. */
  levels: SentLevel[]
}

export interface WeekResponse {
  now: number
  crewId: string
  /** The Monday. */
  week: string
  days: string[]
  today: string
  pace: Pace
  drivers: Driver[]
  /** Today has no points until it closes. */
  rows: WeekRow[]
  /** Whoever won the week before, and by how many points. Null if nobody did. */
  last: { winners: string[], by: number } | null
}

export interface CrewPreview {
  now: number
  name: string
  members: number
  isFull: boolean
  isIn: boolean
}

export interface CrewResponse {
  now: number
  crewId: string
  crews: Crew[]
}

/** What a shared link opens: one lap to beat. */
export interface SharedResponse {
  now: number
  driver: { name: string | null, colour: ColourId }
  day: string
  trackName: string
  pace: Pace
  steps: number
  /** Null once the day is over: their ghost is on a track that has closed. */
  changes: SteerChange[] | null
}

export const CREW_NAME_LENGTH = { least: 2, most: 24 }
export const DRIVER_NAME_LENGTH = { least: 1, most: 16 }
export const MOST_IN_A_CREW = 20

/** What an error says went wrong, so the app can answer it properly. */
export type RefusalCode = 'bad-lap' | 'not-yet' | 'no-track' | 'level-locked' | 'season-needed' | 'name-needed' | 'bad-name' | 'crew-missing' | 'invite-missing' | 'lap-missing' | 'bad-colour' | 'too-many-crews'

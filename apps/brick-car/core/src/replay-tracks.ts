import type { SampleInput } from './samples'
import { z } from 'zod'
import { packSample, sampleStride } from './samples'

/** What else moved in a run, besides the player's car: pieces knocked off it, rivals, and loose things. */
export const ClumpTrackSchema = z.object({
  /** The pieces of the car, by instance id. */
  ids: z.array(z.string()),
  /** Time, position and rotation, over and over: the frame of the car as it was built. */
  samples: z.array(z.number()),
  /** When the car was put back together, if it was. */
  until: z.number().nullable(),
})
export type ClumpTrack = z.infer<typeof ClumpTrackSchema>

export const RivalTrackSchema = z.object({ starter: z.string(), wheelCount: z.number().int(), samples: z.array(z.number()) })
export type RivalTrack = z.infer<typeof RivalTrackSchema>

/** A loose thing, by its place in the environment's list. Only the ones that were touched are kept. */
export const LooseTrackSchema = z.object({ index: z.number().int(), samples: z.array(z.number()) })
export type LooseTrack = z.infer<typeof LooseTrackSchema>

interface Posed {
  position: readonly number[]
  rotation: readonly number[]
}

export interface Bystanders {
  clumps: ReadonlyArray<Posed & { ids: readonly string[] }>
  rivals: ReadonlyArray<Posed & { wheels: SampleInput['wheels'] }>
  loose: readonly Posed[]
}

/** Moved less than this (m, or parts of a rotation) is lying still. */
const STILL = 0.004

const pose = (time: number, at: Posed) => packSample(time, { ...at, wheels: [] })

export class TrackKeeper {
  readonly clumps: ClumpTrack[] = []
  readonly rivals: RivalTrack[]
  private readonly loose = new Map<number, LooseTrack>()
  private readonly rest: Array<{ time: number, pose: number[] }> = []
  private open: ClumpTrack[] = []

  constructor(rivals: ReadonlyArray<{ starter: string, wheelCount: number }> = []) {
    this.rivals = rivals.map(rival => ({ ...rival, samples: [] }))
  }

  /** Call on every tick that the car itself is sampled. */
  record(time: number, { clumps, rivals, loose }: Bystanders) {
    const same = clumps.length === this.open.length && clumps.every((clump, index) => clump.ids[0] === this.open[index]!.ids[0])
    if (!same) {
      // More pieces came off: those already off carry on in their own tracks.
      const carried = clumps.map(clump => this.open.find(track => track.ids[0] === clump.ids[0]))
      for (const track of this.open) {
        if (!carried.includes(track))
          track.until = time
      }
      this.open = clumps.map((clump, index) => {
        const track = carried[index] ?? { ids: [...clump.ids], samples: [], until: null }
        if (!carried[index])
          this.clumps.push(track)
        return track
      })
    }
    clumps.forEach((clump, index) => this.open[index]!.samples.push(...pose(time, clump)))
    rivals.forEach((rival, index) => this.rivals[index]?.samples.push(...packSample(time, rival)))
    loose.forEach((thing, index) => this.follow(index, time, pose(time, thing)))
  }

  /** Loose things are written down only while they move, with where they lay when they started and where they stopped. */
  private follow(index: number, time: number, now: number[]) {
    const before = this.rest[index]
    if (!before) {
      this.rest[index] = { time, pose: now }
      return
    }
    const moving = now.some((value, part) => part > 0 && Math.abs(value - before.pose[part]!) > STILL)
    if (!moving) {
      before.time = time
      return
    }
    const track = this.loose.get(index) ?? { index, samples: [] }
    this.loose.set(index, track)
    if (track.samples.at(-8) !== before.time)
      track.samples.push(before.time, ...before.pose.slice(1))
    track.samples.push(...now)
    this.rest[index] = { time, pose: now }
  }

  get looseTracks() {
    return [...this.loose.values()]
  }

  get size() {
    return [...this.clumps, ...this.rivals, ...this.loose.values()].reduce((sum, track) => sum + track.samples.length, 0)
  }
}

export const POSE_STRIDE = sampleStride(0)

import type { DartsId } from '../cabinet/cabinet'
import type { LandlordId, PubId } from '../landlords/types'
import type { MatId } from '../mats/types'
import type { Save } from './save'
import { z } from 'zod'
import { DARTS } from '../cabinet/cabinet'
import { isLandlordId, PUBS } from '../landlords/landlords'
import { isMatId } from '../mats/mats'
import { RUN, STRENGTH } from '../numbers'
import { MATCHES_IN_A_RUN } from '../run/match'
import { SAVE_VERSION } from './save'

const count = z.number().int().nonnegative()
const amount = z.number()

const matId = z.custom<MatId>(value => typeof value === 'string' && isMatId(value))
const landlordId = z.custom<LandlordId>(value => typeof value === 'string' && isLandlordId(value))
const pubId = z.custom<PubId>(value => PUBS.some(pub => pub.id === value))
const dartsId = z.custom<DartsId>(value => DARTS.some(darts => darts.id === value))

const cabinet = z.object({
  mats: z.array(matId),
  landlords: z.array(landlordId),
  darts: z.array(dartsId),
  best: count.max(MATCHES_IN_A_RUN),
})

const hit = z.object({
  kind: z.enum(['single', 'double', 'treble', 'outer', 'bull', 'miss']),
  number: count,
  base: count,
  times: count,
  points: count,
  x: amount,
  y: amount,
})

const game = z.object({
  run: z.object({
    seed: count,
    match: count.max(MATCHES_IN_A_RUN - 1),
    mats: z.array(matId),
    landlords: z.array(landlordId).length(PUBS.length),
    slate: count,
    livesUsed: count,
  }),
  match: z.object({
    target: count,
    score: count,
    dartsLeft: count,
    dartsInATurn: count.min(1).max(RUN.dartsInATurn),
    hits: z.array(hit),
    inThisTurn: count,
    turnScore: count,
    cameBack: count,
    thrownAgain: count,
    over: z.enum(['won', 'lost']).nullable(),
  }),
  stage: z.enum(['meeting', 'throwing', 'picking', 'lockedIn', 'lost', 'won']),
  shelf: z.enum(['free', 'all']),
  offer: z.array(matId),
  darts: z.array(z.object({ x: amount, y: amount })),
  cleanPubs: z.array(pubId),
  hasMissed: z.boolean(),
  trebleTwenties: count,
})

const play = z.object({ game, cabinetBefore: cabinet })

const save = z.object({
  version: z.literal(SAVE_VERSION),
  cabinet,
  darts: dartsId,
  play: play.nullable(),
  nights: z.record(z.string(), play),
  freeNight: z.string().nullable(),
  unlocked: z.boolean(),
  offered: z.boolean(),
  warmedUp: z.boolean(),
  name: z.string(),
  settings: z.object({
    tapToThrow: z.boolean(),
    strength: z.number().min(STRENGTH.least).max(STRENGTH.most),
    leftHanded: z.boolean(),
    sayTheScore: z.boolean(),
    markRedBeds: z.boolean(),
    sound: z.boolean(),
    crowd: z.boolean(),
    shareCounts: z.boolean(),
  }),
})

export type DecodedSave = { ok: true, value: Save } | { ok: false, reason: 'future' | 'invalid', detail: string }

/** Reads a stored save. One from a newer build is reported as `future`, so it is never written over. */
export function decodeSave(raw: unknown): DecodedSave {
  const version = typeof raw === 'object' && raw !== null && 'version' in raw ? raw.version : undefined
  if (typeof version === 'number' && version > SAVE_VERSION)
    return { ok: false, reason: 'future', detail: `format ${version}` }
  const parsed = save.safeParse(raw)
  if (!parsed.success)
    return { ok: false, reason: 'invalid', detail: parsed.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ') }
  return { ok: true, value: parsed.data }
}

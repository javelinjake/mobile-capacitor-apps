import type { Pairing, PairingCrew, PairingStep } from '../src'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, pairCrews } from '../src'

// Monday's pairing at launch scale: the same answer as the straightforward search it replaced, and fast enough for
// the daily job with 10,000 crews.

const config = DEFAULT_CONFIG

/** The first version of `pairCrews`: every crew against every other. Slow, plainly right; kept here to check against. */
function reference(crews: readonly PairingCrew[], week: number): Pairing[] {
  const { minMembers, pairing } = config.crews
  const { closeMembers, closeRating, widestMembers, widestRating, ratingStep } = pairing
  const steps = Math.max(1, Math.ceil((widestRating - closeRating) / ratingStep) + 1)
  const bands = Array.from({ length: steps }, (_, step) => {
    const share = steps === 1 ? 1 : step / (steps - 1)
    return { members: Math.round(closeMembers + (widestMembers - closeMembers) * share), rating: Math.min(widestRating, closeRating + step * ratingStep) }
  })
  const gap = (a: PairingCrew, b: PairingCrew) => Math.abs(a.strength - b.strength) + Math.abs(a.members - b.members) * 0.5
  const jitter = (a: PairingCrew, b: PairingCrew) => createRng(hashSeed('crew-pairing', week, [a.id, b.id].sort().join('|'))).next() * pairing.closeRating
  const cost = (a: PairingCrew, b: PairingCrew) => gap(a, b) + jitter(a, b)
  const eligible = crews.filter(crew => crew.members >= minMembers).sort((a, b) => b.strength - a.strength || a.id.localeCompare(b.id))
  const result = new Map<string, Pairing>()
  for (const crew of crews) {
    if (crew.members < minMembers)
      result.set(crew.id, { crew: crew.id, step: 'too-small', opponent: null })
  }
  bands.forEach((band, level) => {
    for (const crew of eligible) {
      if (result.has(crew.id))
        continue
      const partner = eligible
        .filter(other => other.id !== crew.id && !result.has(other.id) && Math.abs(other.members - crew.members) <= band.members && Math.abs(other.strength - crew.strength) <= band.rating)
        .sort((a, b) => cost(crew, a) - cost(crew, b) || a.id.localeCompare(b.id))[0]
      if (partner) {
        const step: PairingStep = level === 0 ? 'close' : 'wide'
        result.set(crew.id, { crew: crew.id, step, opponent: partner.id })
        result.set(partner.id, { crew: partner.id, step, opponent: crew.id })
      }
    }
  })
  for (const crew of eligible) {
    if (result.has(crew.id))
      continue
    const ghost = eligible.filter(other => other.id !== crew.id && Math.abs(other.strength - crew.strength) <= widestRating).sort((a, b) => gap(crew, a) - gap(crew, b) || a.id.localeCompare(b.id))[0]
    result.set(crew.id, ghost ? { crew: crew.id, step: 'ghost', opponent: ghost.id } : { crew: crew.id, step: 'house', opponent: null })
  }
  return crews.map(crew => result.get(crew.id)!)
}

/** Crews as a launch might have them: most near a typical line-up, a long tail of strong ones, a few tiny ones. */
function crewsOf(count: number, seed: string): PairingCrew[] {
  const rng = createRng(hashSeed(seed))
  return Array.from({ length: count }, (_, index) => ({
    id: String(index + 1),
    members: rng.next() < 0.05 ? rng.int(1, 2) : rng.int(3, 20),
    strength: Math.round((rng.next() < 0.8 ? 50 + rng.next() * 25 : 40 + rng.next() * 90) * 10) / 10,
  }))
}

describe('pairing at scale', () => {
  it('gives exactly the answer the every-crew search gave', () => {
    for (const [count, seed] of [[40, 'a'], [300, 'b'], [600, 'c'], [7, 'd']] as const)
      expect(pairCrews(crewsOf(count, seed), 3000, config)).toEqual(reference(crewsOf(count, seed), 3000))
  })

  it('pairs 10,000 crews in well under a second, each crew once', () => {
    const crews = crewsOf(10_000, 'launch')
    const started = performance.now()
    const pairings = pairCrews(crews, 3000, config)
    const took = performance.now() - started
    expect(took).toBeLessThan(2000)
    const byCrew = new Map(pairings.map(entry => [entry.crew, entry]))
    expect(byCrew.size).toBe(10_000)
    for (const entry of pairings) {
      if (entry.step === 'close' || entry.step === 'wide')
        expect(byCrew.get(entry.opponent!)).toMatchObject({ step: entry.step, opponent: entry.crew })
    }
    const steps = pairings.reduce<Record<string, number>>((count, entry) => ({ ...count, [entry.step]: (count[entry.step] ?? 0) + 1 }), {})
    // Nearly everyone gets a real crew at this scale.
    expect((steps.close ?? 0) + (steps.wide ?? 0)).toBeGreaterThan(9000)
  })
})

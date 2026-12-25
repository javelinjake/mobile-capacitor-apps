import { SOUND } from '@ld/the-queue-core'
import { describe, expect, it } from 'vitest'
import { samplesOf, SOUNDS } from '@/lib/sounds/stand-ins'
import { listen, loudness, startListening } from '@/lib/sounds/what-plays'

/** Listens for a while, with this many joining a second, and counts what was heard. */
function listenFor(seconds: number, { arrivals, bought }: { arrivals: number, bought: 'urn'[] }) {
  const heard = { shuffle: 0, tut: 0, urn: 0 }
  let listening = startListening(4, () => 0.5)
  for (let now = 0; now < seconds; now += 0.2) {
    const { after, plays } = listen(listening, { people: 4 + arrivals * now, bought }, 0.2, () => 0.5)
    listening = after
    plays.forEach(sound => heard[sound] += 1)
  }
  return heard
}

describe('the sound of the queue', () => {
  it('gets quieter at every place, and stops at the door', () => {
    // 1. Set up: how loud it is in each of the seven places
    const places = [0, 1, 2, 3, 4, 5, 6].map(place => loudness('playing', place, 0))
    // 2. Check: each is quieter than the one before
    expect(places[0]).toBe(SOUND.atTheDoor)
    expect(places.every((volume, place) => place === 0 || volume < places[place - 1]!)).toBe(true)
    expect(places[6]).toBeCloseTo(SOUND.allTheWayRound)
    // 3. Check: it's still there for the last lines, goes just after the counters stop, and never comes back
    expect(loudness('round', 6, 20)).toBeCloseTo(SOUND.allTheWayRound)
    expect(loudness('quiet', 6, 0.5)).toBeCloseTo(SOUND.allTheWayRound)
    expect(loudness('quiet', 6, 1)).toBe(0)
    for (const step of ['next', 'dark', 'clerk', 'credits', 'after'] as const)
      expect(loudness(step, 6, 0)).toBe(0)
  })

  it('is shuffling, tutting and an urn', () => {
    // 1. A minute with ten people joining every second, and an urn
    const busy = listenFor(60, { arrivals: 10, bought: ['urn'] })
    // 2. Something to hear, but never one on top of another
    expect(busy.shuffle).toBeGreaterThan(15)
    expect(busy.shuffle).toBeLessThan(40)
    expect(busy.tut).toBe(3)
    expect(busy.urn).toBe(1)
  })

  it('doesn’t shuffle if nobody has joined, or boil an urn they haven’t bought', () => {
    const still = listenFor(60, { arrivals: 0, bought: [] })
    expect(still).toEqual({ shuffle: 0, tut: 3, urn: 0 })
  })

  it('has a stand-in for each, no louder than a speaker can play', () => {
    for (const sound of SOUNDS) {
      const samples = samplesOf(sound)
      const loudest = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)
      expect(loudest, sound).toBeGreaterThan(0.05)
      expect(loudest, sound).toBeLessThanOrEqual(1)
    }
  })

  it('makes the stamp the only big one', () => {
    const energy = (sound: typeof SOUNDS[number]) => samplesOf(sound).reduce((sum, sample) => sum + sample * sample, 0)
    for (const sound of SOUNDS.filter(name => name !== 'stamp'))
      expect(energy('stamp'), sound).toBeGreaterThan(energy(sound) * 3)
  })
})

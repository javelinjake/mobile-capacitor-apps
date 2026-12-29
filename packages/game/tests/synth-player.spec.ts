import { describe, expect, it, vi } from 'vitest'
import { createSynthPlayer } from '../src'

function fakeContext() {
  const started: string[] = []
  const stopped: string[] = []
  const context = {
    state: 'running',
    destination: {},
    resume: vi.fn(async () => {}),
    createGain: () => ({ gain: { value: 1 }, connect: (target: unknown) => target }),
    createBufferSource: () => {
      const node = {
        buffer: null as unknown as { name: string },
        loop: false,
        connect: (target: unknown) => target,
        start: () => void started.push(node.buffer.name),
        stop: () => void stopped.push(node.buffer.name),
      }
      return node
    },
  }
  return { context: context as unknown as AudioContext, started, stopped }
}

const settled = () => new Promise(resolve => setTimeout(resolve, 0))
const sound = { seconds: 0.01, draw: () => {} }

function setup(on = { sound: true, music: true }) {
  const fake = fakeContext()
  const clock = { now: 0 }
  const player = createSynthPlayer({
    sounds: { pop: sound },
    music: { band: sound, rival: sound },
    soundOn: () => on.sound,
    musicOn: () => on.music,
    now: () => clock.now,
    audio: { context: fake.context, loadBuffer: async (_context, name) => ({ name }) as unknown as AudioBuffer },
  })
  return { ...fake, player, clock, on }
}

describe('createSynthPlayer', () => {
  it('plays a sound when it is asked for, and none while sound is off', async () => {
    const { player, started, on } = setup()
    player.play('pop')
    await settled()
    expect(started).toEqual(['pop'])
    on.sound = false
    player.play('pop')
    await settled()
    expect(started).toEqual(['pop'])
  })

  it('drops a sound that could not start in time, so a run of taps never comes out as a burst', async () => {
    const { player, started, clock } = setup()
    player.play('pop')
    clock.now = 400
    await settled()
    expect(started).toEqual([])
  })

  it('holds the music until a touch has woken audio, then swaps one loop for the next', async () => {
    const { player, started, stopped } = setup()
    player.music('band')
    await settled()
    expect(started).toEqual([])
    player.wake()
    await settled()
    player.music('rival')
    await settled()
    expect(started).toEqual(['band', 'rival'])
    expect(stopped).toEqual(['band'])
  })

  it('stops and starts the music with its own switch', async () => {
    const { player, started, stopped, on } = setup()
    player.music('band')
    player.wake()
    await settled()
    on.music = false
    player.wake()
    await settled()
    expect(stopped).toEqual(['band'])
    on.music = true
    player.wake()
    await settled()
    expect(started).toEqual(['band', 'band'])
  })
})

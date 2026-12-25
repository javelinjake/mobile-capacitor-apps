import type { LoopName, PlaceSound } from './places'
import { synthBuffer } from '@ld/game'
import { drawGull, emptyLoop, GULLS, LOOPS } from './places'
import { FADE } from './tune-player'

const LOOP_FADE = FADE * 1.4
/** Seconds between one gull and the next: at least this, and up to so much more. */
const GULL_WAITS = { least: 9, more: 22 }

interface Running {
  source: AudioBufferSourceNode
  volume: GainNode
}

/** The sea, the rain and the bees: loops that fade in and out as you walk about, and a gull now and then. */
export function createPlacePlayer(context: BaseAudioContext, out: AudioNode, roll: () => number) {
  const drawn = new Map<string, AudioBuffer>()
  /** Loops part way through being drawn, and how many layers each has. */
  const drawing = new Map<LoopName, { samples: Float32Array, layers: number }>()
  const running = new Map<LoopName, Running>()
  let place: PlaceSound | null = null
  let isHeld = false
  let gullTimer: ReturnType<typeof setTimeout> | undefined
  let drawTimer: ReturnType<typeof setTimeout> | undefined

  /** Draws one more layer of a loop. Gives the loop once it is finished. */
  function drawMore(name: LoopName): AudioBuffer | null {
    const found = drawn.get(name)
    if (found)
      return found
    const { samples, layers } = drawing.get(name) ?? { samples: emptyLoop(name), layers: 0 }
    const layer = LOOPS[name].layers[layers]
    if (layer) {
      layer(samples)
      drawing.set(name, { samples, layers: layers + 1 })
      return null
    }
    drawing.delete(name)
    const buffer = synthBuffer(context, samples)
    drawn.set(name, buffer)
    return buffer
  }

  function fadeTo(volume: GainNode, level: number) {
    const now = context.currentTime
    const from = volume.gain.value
    volume.gain.cancelScheduledValues(now)
    volume.gain.setValueAtTime(from, now)
    volume.gain.linearRampToValueAtTime(level, now + LOOP_FADE)
  }

  function stopLoop(name: LoopName, { source, volume }: Running) {
    fadeTo(volume, 0)
    source.stop(context.currentTime + LOOP_FADE)
    source.addEventListener('ended', () => volume.disconnect())
    running.delete(name)
  }

  function startLoop(name: LoopName, buffer: AudioBuffer, level: number) {
    const source = context.createBufferSource()
    const volume = context.createGain()
    source.buffer = buffer
    source.loop = true
    volume.gain.value = 0
    source.connect(volume).connect(out)
    // Somewhere in the middle, so a place does not always open on the same wave.
    source.start(0, roll() * buffer.duration)
    running.set(name, { source, volume })
    fadeTo(volume, level)
  }

  /** A little at a time with a breath between, because an old phone takes a frame or two to draw a layer. */
  function startMissing() {
    clearTimeout(drawTimer)
    const missing = Object.entries(place?.loops ?? {}).find(([name]) => !running.has(name as LoopName))
    if (!missing || isHeld)
      return
    const [name, level] = missing as [LoopName, number]
    drawTimer = setTimeout(() => {
      const buffer = drawMore(name)
      if (buffer)
        startLoop(name, buffer, level)
      startMissing()
    }, drawn.has(name) ? 0 : 30)
  }

  function waitForGull() {
    clearTimeout(gullTimer)
    if (isHeld || !place?.gulls)
      return
    gullTimer = setTimeout(() => {
      callGull(place?.gulls ?? 0)
      waitForGull()
    }, (GULL_WAITS.least + roll() * GULL_WAITS.more) * 1000)
  }

  function callGull(level: number) {
    const which = Math.floor(roll() * GULLS)
    const buffer = drawn.get(`gull ${which}`) ?? synthBuffer(context, drawGull(which))
    drawn.set(`gull ${which}`, buffer)
    const source = context.createBufferSource()
    const volume = context.createGain()
    source.buffer = buffer
    source.playbackRate.value = 0.92 + roll() * 0.14
    volume.gain.value = level * (0.5 + roll() * 0.5)
    source.connect(volume).connect(out)
    source.addEventListener('ended', () => volume.disconnect())
    source.start()
  }

  return {
    show(next: PlaceSound | null) {
      if (next === place)
        return
      place = next
      for (const [name, loop] of [...running]) {
        const level = place?.loops[name]
        if (level === undefined)
          stopLoop(name, loop)
        else
          fadeTo(loop.volume, level)
      }
      startMissing()
      waitForGull()
    },
    hold(value: boolean) {
      isHeld = value
      startMissing()
      waitForGull()
    },
  }
}

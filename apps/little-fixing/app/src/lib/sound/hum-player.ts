import type { Tune } from './notes'
import { synthBuffer } from '@ld/game'
import { drawHum, humRate } from './hum'

/** How quickly the hum follows you, in seconds. */
const FOLLOW = 0.12
/** Smaller changes than this cannot be heard, and it is asked every frame. */
const SMALLEST = 0.02

interface Running {
  name: string
  /** How fast it is being turned, which puts it in key. */
  rate: number
  source: AudioBufferSourceNode
  volume: GainNode
}

/** The printer's three notes, as loud as you are near, in tune with whatever the place is playing. */
export function createHumPlayer(context: BaseAudioContext, out: AudioNode) {
  const drawn = new Map<string, AudioBuffer>()
  let running: Running | null = null
  let level = 0

  function stop() {
    if (!running)
      return
    const { source, volume } = running
    volume.gain.setTargetAtTime(0, context.currentTime, FOLLOW)
    source.stop(context.currentTime + FOLLOW * 7)
    source.addEventListener('ended', () => volume.disconnect())
    running = null
  }

  function start(tune: Tune, isNearlyDone: boolean, name: string) {
    const buffer = drawn.get(name) ?? synthBuffer(context, drawHum(tune.mode, isNearlyDone))
    drawn.set(name, buffer)
    const source = context.createBufferSource()
    const volume = context.createGain()
    source.buffer = buffer
    source.loop = true
    volume.gain.value = 0
    source.connect(volume).connect(out)
    source.start()
    running = { name, rate: 1, source, volume }
  }

  return {
    set(wanted: number, isNearlyDone: boolean, tune: Tune) {
      const next = Math.min(1, Math.max(0, wanted))
      if (next < SMALLEST) {
        level = 0
        return stop()
      }
      const name = `${tune.mode} ${isNearlyDone}`
      const isNew = running?.name !== name
      if (isNew) {
        stop()
        start(tune, isNearlyDone, name)
      }
      if (!running)
        return
      const rate = humRate(tune.key)
      if (running.rate !== rate) {
        running.rate = rate
        running.source.playbackRate.value = rate
      }
      if (isNew || Math.abs(next - level) >= SMALLEST) {
        level = next
        running.volume.gain.setTargetAtTime(level, context.currentTime, FOLLOW)
      }
    },
  }
}

import { SYNTH_SAMPLE_RATE, synthBuffer } from '@ld/game'
import { addLoopedHush, addLoopedTone } from './draw'

/**
 * The sound of plastic going down, for as long as it does. You can hear how it is going: a steady purr when the line is
 * right, high and scraping when it is squashed, and thin and low when it is falling through the air.
 */

/** How quickly it follows the nozzle, in seconds. */
const FOLLOW = 0.05
const LOOP_SECONDS = 1.5

export function drawPurr(): Float32Array {
  const samples = new Float32Array(Math.floor(LOOP_SECONDS * SYNTH_SAMPLE_RATE))
  // A whole number of swells to a loop, so it has no seam.
  addLoopedTone(samples, { hertz: 196, gain: 0.3, overtones: [1, 0.5, 0.3, 0.16, 0.1], level: through => 0.84 + 0.16 * Math.sin(2 * Math.PI * 24 * through) })
  addLoopedTone(samples, { hertz: 294, gain: 0.12, overtones: [1, 0.3, 0.12], wanders: { by: 0.4, times: 2 } })
  return samples
}

export function drawScrape(): Float32Array {
  const samples = new Float32Array(Math.floor(LOOP_SECONDS * SYNTH_SAMPLE_RATE))
  addLoopedHush(samples, { middle: () => 2500, narrow: 2.4, gain: 0.6, seed: 111, level: through => 0.7 + 0.3 * Math.sin(2 * Math.PI * 17 * through) })
  return samples
}

/** What a line sounds like. `gap` is how thick it is against one that is right: 1 is right, 0 is squashed flat. */
export function lineSound(gap: number): { rate: number, purr: number, scrape: number } {
  const [squashed, loose] = [Math.max(0, 1 - gap), Math.max(0, gap - 1)]
  return {
    rate: 1 + squashed * 0.55 - Math.min(0.42, loose * 0.2),
    purr: 1 - Math.min(0.75, loose * 0.34) - squashed * 0.25,
    scrape: Math.max(0, squashed - 0.35) * 1.5,
  }
}

interface Loop {
  source: AudioBufferSourceNode
  volume: GainNode
}

export function createLinePlayer(context: BaseAudioContext, out: AudioNode) {
  let buffers: { purr: AudioBuffer, scrape: AudioBuffer } | null = null
  let running: { purr: Loop, scrape: Loop } | null = null

  function loop(buffer: AudioBuffer): Loop {
    const [source, volume] = [context.createBufferSource(), context.createGain()]
    source.buffer = buffer
    source.loop = true
    volume.gain.value = 0
    source.connect(volume).connect(out)
    source.start()
    return { source, volume }
  }

  function stop() {
    if (!running)
      return
    for (const { source, volume } of [running.purr, running.scrape]) {
      volume.gain.setTargetAtTime(0, context.currentTime, FOLLOW)
      source.stop(context.currentTime + FOLLOW * 7)
      source.addEventListener('ended', () => volume.disconnect())
    }
    running = null
  }

  return {
    /** Null when no plastic is going down. Safe to call every frame. */
    set(gap: number | null) {
      if (gap === null)
        return stop()
      buffers ??= { purr: synthBuffer(context, drawPurr()), scrape: synthBuffer(context, drawScrape()) }
      running ??= { purr: loop(buffers.purr), scrape: loop(buffers.scrape) }
      const { rate, purr, scrape } = lineSound(gap)
      const now = context.currentTime
      running.purr.source.playbackRate.setTargetAtTime(rate, now, FOLLOW)
      running.purr.volume.gain.setTargetAtTime(purr, now, FOLLOW)
      running.scrape.volume.gain.setTargetAtTime(scrape, now, FOLLOW)
    },
  }
}

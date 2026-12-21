/**
 * Clock sync. The phone pings with its own time `t0`, the server answers with its time `ts`, and the phone notes
 * when the answer arrived, `t1`. The server's clock is then the phone's plus an offset. The sample with the shortest
 * round trip is the most trustworthy, so that one is used.
 */
export interface ClockSample {
  offset: number
  roundTrip: number
}

export function clockSample(t0: number, ts: number, t1: number): ClockSample {
  return { offset: ts - (t0 + t1) / 2, roundTrip: Math.max(0, t1 - t0) }
}

/** The newest `keep` samples, with this one added. */
export function addClockSample(samples: readonly ClockSample[], sample: ClockSample, keep: number): ClockSample[] {
  return [...samples, sample].slice(-keep)
}

/** The offset to add to the phone's clock to get the server's. Zero until there is a sample. */
export function clockOffset(samples: readonly ClockSample[]): number {
  if (samples.length === 0)
    return 0
  return samples.reduce((best, sample) => (sample.roundTrip < best.roundTrip ? sample : best)).offset
}

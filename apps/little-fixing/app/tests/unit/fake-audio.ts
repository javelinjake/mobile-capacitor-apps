import { vi } from 'vitest'

/** A phone's audio with no speaker: it writes down what it was asked to play, and its clock moves when a test says. */
export function fakeAudio() {
  const sources: FakeSource[] = []
  const gains: ReturnType<typeof fakeParam>[] = []
  const context = Object.assign(new EventTarget(), {
    state: 'suspended' as AudioContextState,
    currentTime: 0,
    destination: {},
    resume: vi.fn(async () => turn('running')),
    suspend: vi.fn(async () => turn('suspended')),
    createGain() {
      const gain = fakeParam(1)
      gains.push(gain)
      return { gain, connect: (to: unknown) => to, disconnect: () => {} }
    },
    createPeriodicWave: () => ({}),
    createBuffer: (_channels: number, length: number, rate: number) => ({ duration: length / rate, copyToChannel: () => {} }),
    createOscillator: () => source('note'),
    createBufferSource: () => source('buffer'),
  })

  function turn(state: AudioContextState) {
    context.state = state
    context.dispatchEvent(new Event('statechange'))
  }

  function source(kind: FakeSource['kind']) {
    const made: FakeSource = Object.assign(new EventTarget(), {
      kind,
      loop: false,
      buffer: null,
      starts: Number.NaN,
      stops: Number.POSITIVE_INFINITY,
      frequency: fakeParam(440),
      detune: fakeParam(0),
      playbackRate: fakeParam(1),
      setPeriodicWave: () => {},
      connect: (to: unknown) => to,
      disconnect: () => {},
      start(at = 0) {
        made.starts = Math.max(at, context.currentTime)
      },
      stop(at = 0) {
        made.stops = Math.min(made.stops, Math.max(at, context.currentTime))
      },
    })
    sources.push(made)
    return made
  }

  return {
    context: context as unknown as AudioContext,
    sources,
    /** How open the way to the speaker is for the small sounds. The shared audio manager makes it before anything else. */
    effects: () => gains[0]!.value,
    notes: () => sources.filter(({ kind }) => kind === 'note'),
    /** What can be heard at this moment. */
    heard: () => sources.filter(({ starts, stops }) => starts <= context.currentTime && stops > context.currentTime),
    /** Lets time pass, for the audio and for anything waiting on a timer. */
    async pass(seconds: number) {
      for (let step = 0; step < seconds * 20; step++) {
        if (context.state === 'running')
          context.currentTime += 0.05
        await vi.advanceTimersByTimeAsync(50)
      }
    },
  }
}

interface FakeSource extends EventTarget {
  kind: 'note' | 'buffer'
  loop: boolean
  starts: number
  stops: number
  frequency: ReturnType<typeof fakeParam>
  playbackRate: ReturnType<typeof fakeParam>
}

function fakeParam(value: number) {
  const param = {
    value,
    cancelScheduledValues: () => param,
    setValueAtTime(next: number) {
      param.value = next
      return param
    },
    linearRampToValueAtTime: (_next: number) => param,
    setTargetAtTime(next: number) {
      param.value = next
      return param
    },
  }
  return param
}

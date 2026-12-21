/**
 * Sounds made from arithmetic, because the game ships no audio files yet. They are placeholders in the handover: each is
 * a short, plain waveform that can be replaced by recorded sound without changing anything that plays them.
 */
export const SAMPLE_RATE = 22050

export type SoundName = 'snap' | 'tap' | 'bump' | 'finish' | 'count' | 'go' | 'error'

const TAU = Math.PI * 2

/** A seeded noise source, so a sound is the same every time it is made. */
function noise(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x80000000 - 1
  }
}

function tone(samples: Float32Array, start: number, seconds: number, frequency: number, gain: number, decay: number) {
  const from = Math.floor(start * SAMPLE_RATE)
  const count = Math.floor(seconds * SAMPLE_RATE)
  for (let i = 0; i < count && from + i < samples.length; i++) {
    const t = i / SAMPLE_RATE
    const attack = Math.min(1, i / (SAMPLE_RATE * 0.004))
    samples[from + i]! += Math.sin(TAU * frequency * t) * gain * Math.exp(-t * decay) * attack
  }
}

export function renderSound(name: SoundName): Float32Array {
  const rand = noise(name.length * 7919)
  const length = { snap: 0.09, tap: 0.05, bump: 0.22, finish: 0.7, count: 0.12, go: 0.3, error: 0.35 }[name]
  const samples = new Float32Array(Math.floor(length * SAMPLE_RATE))
  switch (name) {
    case 'snap':
      tone(samples, 0, 0.09, 1500, 0.6, 55)
      for (let i = 0; i < 400; i++)
        samples[i]! += rand() * 0.35 * (1 - i / 400)
      break
    case 'tap':
      tone(samples, 0, 0.05, 880, 0.5, 60)
      break
    case 'bump':
      tone(samples, 0, 0.22, 85, 0.9, 16)
      for (let i = 0; i < 1800; i++)
        samples[i]! += rand() * 0.4 * (1 - i / 1800)
      break
    case 'finish':
      tone(samples, 0, 0.25, 523, 0.45, 5)
      tone(samples, 0.12, 0.25, 659, 0.45, 5)
      tone(samples, 0.24, 0.45, 784, 0.5, 4)
      break
    case 'count':
      tone(samples, 0, 0.12, 660, 0.5, 14)
      break
    case 'go':
      tone(samples, 0, 0.3, 990, 0.55, 8)
      break
    case 'error':
      tone(samples, 0, 0.17, 330, 0.5, 9)
      tone(samples, 0.16, 0.19, 247, 0.5, 9)
      break
  }
  for (let i = 0; i < samples.length; i++)
    samples[i] = Math.max(-1, Math.min(1, samples[i]!))
  return samples
}

/** A soft looping backing: a slow chord arpeggio that fades at both ends so the loop is seamless. */
export function renderMusic(seconds = 8): Float32Array {
  const samples = new Float32Array(Math.floor(seconds * SAMPLE_RATE))
  const chord = [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 349.23]
  const step = seconds / chord.length
  chord.forEach((frequency, index) => {
    tone(samples, index * step, step * 1.6, frequency, 0.16, 1.6)
    tone(samples, index * step, step * 1.6, frequency / 2, 0.1, 1.2)
  })
  const fade = Math.floor(SAMPLE_RATE * 0.25)
  for (let i = 0; i < fade; i++) {
    const k = i / fade
    samples[i]! *= k
    samples[samples.length - 1 - i]! *= k
  }
  return samples
}

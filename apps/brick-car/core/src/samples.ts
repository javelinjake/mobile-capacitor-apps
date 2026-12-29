/** How a moving thing is written down in a replay, and read back. */

/** Numbers per sample: time, position (3), rotation (4), then steer, spin and height for each wheel. */
export const sampleStride = (wheelCount: number) => 8 + wheelCount * 3

export interface ReplayFrame {
  position: [number, number, number]
  rotation: [number, number, number, number]
  wheels: Array<{ steer: number, spin: number, localY: number }>
}

export interface SampleInput {
  position: readonly number[]
  rotation: readonly number[]
  wheels: ReadonlyArray<{ steerAngle: number, spin: number, local: readonly number[] }>
}

/** One moment of the run as plain numbers, ready to store. */
export function packSample(time: number, state: SampleInput): number[] {
  const out = [time, state.position[0]!, state.position[1]!, state.position[2]!, state.rotation[0]!, state.rotation[1]!, state.rotation[2]!, state.rotation[3]!]
  for (const wheel of state.wheels)
    out.push(wheel.steerAngle, wheel.spin, wheel.local[1]!)
  return out
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function slerp(a: readonly number[], b: readonly number[], t: number): [number, number, number, number] {
  let [bx, by, bz, bw] = [b[0]!, b[1]!, b[2]!, b[3]!]
  let dot = a[0]! * bx + a[1]! * by + a[2]! * bz + a[3]! * bw
  if (dot < 0) {
    [bx, by, bz, bw, dot] = [-bx, -by, -bz, -bw, -dot]
  }
  if (dot > 0.9995) {
    const q: [number, number, number, number] = [lerp(a[0]!, bx, t), lerp(a[1]!, by, t), lerp(a[2]!, bz, t), lerp(a[3]!, bw, t)]
    const length = Math.hypot(...q)
    return [q[0] / length, q[1] / length, q[2] / length, q[3] / length]
  }
  const theta = Math.acos(dot)
  const sin = Math.sin(theta)
  const wa = Math.sin((1 - t) * theta) / sin
  const wb = Math.sin(t * theta) / sin
  return [a[0]! * wa + bx * wb, a[1]! * wa + by * wb, a[2]! * wa + bz * wb, a[3]! * wa + bw * wb]
}

/** Where something recorded was at a time, blended between the two nearest samples. Clamped to the recorded range. */
export function frameAt(replay: { samples: readonly number[], stride: number, wheelCount: number }, time: number): ReplayFrame {
  const { samples, stride, wheelCount } = replay
  const count = Math.floor(samples.length / stride)
  if (count === 0)
    return { position: [0, 0, 0], rotation: [0, 0, 0, 1], wheels: [] }
  let low = 0
  let high = count - 1
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (samples[mid * stride]! <= time)
      low = mid
    else
      high = mid
  }
  const a = low * stride
  const b = Math.min(low + 1, count - 1) * stride
  const span = samples[b]! - samples[a]!
  const t = span > 1e-9 ? Math.min(1, Math.max(0, (time - samples[a]!) / span)) : 0
  const wheels = Array.from({ length: wheelCount }, (_, i) => {
    const o = 8 + i * 3
    return { steer: lerp(samples[a + o]!, samples[b + o]!, t), spin: lerp(samples[a + o + 1]!, samples[b + o + 1]!, t), localY: lerp(samples[a + o + 2]!, samples[b + o + 2]!, t) }
  })
  return {
    position: [lerp(samples[a + 1]!, samples[b + 1]!, t), lerp(samples[a + 2]!, samples[b + 2]!, t), lerp(samples[a + 3]!, samples[b + 3]!, t)],
    rotation: slerp(samples.slice(a + 4, a + 8), samples.slice(b + 4, b + 8), t),
    wheels,
  }
}

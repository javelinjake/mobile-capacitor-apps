// A film strip sampled in seconds. World positions are metres from the centre of the goal.
// These three authored plays are illustrations. No game rule, clock or saved club is involved.
/** How a play ends: in, saved (pushed away), caught or smothered, off the post or bar, blocked by a defender, or wide or over. */
export type Finish = 'goal' | 'save' | 'catch' | 'post' | 'bar' | 'block' | 'wide'
export type XY = [number, number]
export type XYZ = [number, number, number]
type Key = [time: number, across: number, down: number]
export type Track = Key[]
export interface Move {
  id: Finish
  label: string
  minute: number
  player: string
  commentary: string[]
  pass: number
  receive: number
  shoot: number
  impact: number
  target: XYZ
  bend: number
  runs: Track[]
  /** 1 as authored. -1 mirrors the play across the centre of the goal. */
  side?: 1 | -1
  /**
   * Whether runs 0, 1 and 4 (the attackers) wear the home strip. A replay from a report always shows the attacking
   * side as home; the prototype's save has its attackers away.
   */
  homeAttacks?: boolean
  /** A set piece: the ball waits here until the shot (a penalty or free kick), with no pass. */
  still?: XY
  /** A first contact on the way from passer to shooter (a parry, the post, a block): reached at `at`, at `point`. */
  via?: { at: number, point: XYZ }
  /** How high the pass rises (a cross, a corner, a clearance), in metres. */
  loft?: number
  /** How high the shot rises above its straight line (a chip, a dipping drive), in metres. */
  lift?: number
  /** After the bar or a block: how fast it comes back out (under 0, on over the goal) and how hard it bounces up. */
  out?: number
  up?: number
  /** The keeper goes the wrong way: a penalty that sends him the other way. */
  wrongWay?: boolean
  keeperReach?: number
  /** How high the ball is met (a header, a volley at the far post), in metres. On the ground when left out. */
  meet?: number
  /** Which run takes the shot: 1, the shooter, unless a defender puts it in himself (an own goal). */
  striker?: number
}
export const LENGTH = 6.4
export const POST = 3.2
export const BAR = 2.48
export const moves: Move[] = [
  {
    id: 'goal',
    label: 'Goal',
    minute: 12,
    player: 'Reyes',
    commentary: ['Ward races down the right.', 'A low cross for Reyes…', 'Reyes hits it first time!', 'Reyes finds the top corner!'],
    pass: 2.15,
    receive: 3.13,
    shoot: 3.13,
    impact: 3.78,
    target: [2.8, 0, 1.95],
    bend: -0.54,
    runs: [
      [[0, 6.6, 12.6], [1.1, 7.24, 7.8], [2.15, 6.55, 3.2], [2.78, 5.62, 1.86], [3.7, 4.92, 2.1], [4.65, 4.3, 3.8], [6.5, -0.65, 6.8]],
      [[0, -4.8, 13], [1.54, -4.23, 9.65], [2.5, -3, 8.3], [3.13, -1.72, 6.63], [3.83, -0.9, 5.1], [4.38, -1.4, 4.65], [5.1, -3.35, 5.42], [6.55, -6.5, 8.7]],
      [[0, 4.25, 10.6], [1.16, 4.92, 6.45], [2.18, 5.3, 4.34], [2.85, 4.02, 3.42], [3.9, 3.12, 3.3], [5.8, 2.8, 3.5]],
      [[0, -1.2, 9.4], [1.35, -1.5, 6.74], [2.4, -0.54, 5.16], [3.22, 0.88, 5.76], [3.9, 1.68, 4.68], [6.5, 1.15, 3.15]],
      [[0, -8.9, 8], [1.75, -7.7, 5.6], [3.1, -6.67, 3.3], [4.4, -5.7, 2.8], [6.5, -7.6, 6.3]],
      [[0, 0.1, 12.6], [2, 0, 10.7], [3.3, -3.28, 9.7], [4, -3.86, 8.98], [6.55, -2.7, 8.23]],
    ],
  },
  {
    id: 'save',
    label: 'Save',
    minute: 26,
    player: 'Cole',
    commentary: ['Silva slips the ball through.', 'Park takes a touch inside…', 'A drive across goal!', 'Cole at full stretch! Tipped wide.'],
    pass: 1.24,
    receive: 2.1,
    shoot: 3.23,
    impact: 3.81,
    target: [-2.53, 0.92, 1.37],
    bend: 0.28,
    runs: [
      [[0, -6.1, 10], [1.24, -4.98, 7.63], [2, -3.8, 6.72], [3.23, -3.58, 5.3], [4.4, -4.15, 3.85], [6.4, -5.86, 2.85]],
      [[0, 6.1, 13.23], [1.45, 4.48, 10.78], [2.1, 3.35, 9.23], [2.73, 2.42, 7.5], [3.23, 1.68, 6.82], [4.15, 0.58, 5.57], [5.65, 0.28, 5.18], [6.5, 0.32, 5.3]],
      [[0, -3.1, 8.8], [1.35, -2.86, 5.98], [2.61, -1.75, 4.43], [3.53, -2.3, 4.46], [4.8, -3.67, 3.13], [6.45, -5.64, 1.8]],
      [[0, 1.3, 10.4], [1.7, 3.9, 7.16], [2.5, 3.89, 6.8], [3.1, 3.87, 5.59], [3.55, 3.54, 4.95], [5.5, 1.3, 3.4]],
      [[0, 8.3, 8], [2.3, 7.12, 5.4], [3.89, 6.71, 2.44], [6.5, 5.61, 2.2]],
      [[0, -0.8, 14.36], [2.16, -0.45, 11.32], [3.44, 1.86, 9.47], [4.24, 4.8, 7.74], [6.45, 1.55, 6.74]],
    ],
  },
  {
    id: 'post',
    label: 'Near miss',
    minute: 38,
    player: 'Ward',
    commentary: ['Reyes lays it back to Ward.', 'Ward cuts in from the left…', 'He curls it past the keeper…', 'Off the post! So close for Ward.'],
    pass: 1.05,
    receive: 1.83,
    shoot: 3.06,
    impact: 3.85,
    target: [POST - 0.01, 0.18, 1.04],
    bend: -0.88,
    runs: [
      [[0, 3.1, 8.6], [1.05, 2.15, 6.38], [1.99, 2.67, 5.04], [3.45, 4.42, 3.25], [4.35, 5.46, 1.63], [6.45, 7.61, 3.5]],
      [[0, -7.47, 12.41], [1.21, -6.52, 10.45], [1.83, -5.66, 9.52], [2.46, -4.26, 8.75], [3.06, -2.84, 8.17], [3.76, -1.61, 7.2], [4.52, -1.36, 6.91], [6.5, -2, 7.54]],
      [[0, 1.34, 6.18], [1.4, 0.43, 4.44], [2.8, 1.8, 4.8], [3.83, 2.15, 4.21], [5.13, 2.95, 4.15], [6.55, 4.92, 3.38]],
      [[0, -3.92, 9.36], [1.88, -3.8, 7.29], [2.59, -4.59, 6.56], [3.38, -4.72, 5.49], [4.12, -4.34, 5.26], [6.45, -1.71, 5.71]],
      [[0, -7.49, 6.36], [2, -6.4, 4.15], [3.85, -5.1, 3.23], [6.41, -3.22, 3.15]],
      [[0, 4.35, 13.38], [1.95, 2.1, 11.09], [3.89, 0.97, 9.31], [6.48, 0.88, 8.27]],
    ],
  },
]

export const sideOf = (m: Move) => m.side ?? 1
/** Runs 0 (the passer), 1 (the shooter) and 4 attack; 2, 3 and 5 defend. */
export const attacks = (i: number) => i === 0 || i === 1 || i === 4 || i === 6 || i === 8
export const attackersHome = (m: Move) => m.homeAttacks ?? m.id !== 'save'
/** The keeper stops it: pushed away or held. */
export const kept = (m: Move) => m.id === 'save' || m.id === 'catch'
/** Which way the shot goes across the goal, and so the keeper's dive: towards the shot's side of the goal. */
export const shotSide = (m: Move) => Math.sign(m.target[0]) || sideOf(m)

// The same play attacking the other flank. The broadcast camera stays where it is.
export function mirror(m: Move): Move {
  return {
    ...m,
    side: sideOf(m) === 1 ? -1 : 1,
    bend: -m.bend,
    target: [-m.target[0], m.target[1], m.target[2]],
    runs: m.runs.map(run => run.map(([t, x, y]): Key => [t, -x, y])),
  }
}

export const mix = (a: number, b: number, u: number) => a + (b - a) * u
export const unit = (x: number) => Math.max(0, Math.min(1, x))
export function ease(t: number, start: number, end: number) {
  const u = unit((t - start) / (end - start))
  return u * u * (3 - 2 * u)
}

/** The side the keeper dives to: the shot's, or the other way when he is sent the wrong way. */
export const diveSide = (m: Move) => m.wrongWay ? -shotSide(m) : shotSide(m)
/** Where the keeper stands on his line before he dives, across the goal: shuffling in from his post as the play builds. */
export const keeperX = (m: Move, t: number) => mix((kept(m) ? 0.82 : 0.94) * diveSide(m), diveSide(m) * 0.09, ease(t, m.pass - 0.2, m.shoot + 0.09))

// Cubic interpolation with a shared velocity at each key. Short passes and changes of
// direction can be scrubbed backwards with exactly the same foot and ball positions.
export function runAt(path: Track, t: number): XY {
  let i = 1
  while (i < path.length - 1 && path[i][0] < t)
    i++
  const a = path[i - 1]
  const b = path[i]
  const previous = path[Math.max(0, i - 2)]
  const next = path[Math.min(path.length - 1, i + 1)]
  const length = b[0] - a[0]
  const u = unit((t - a[0]) / length)
  const component = (k: 1 | 2) => mix(a[k], b[k], u * u * (3 - 2 * u))
    + length * u * (1 - u) * ((1 - u) * (b[k] - previous[k]) / (b[0] - previous[0]) - u * (next[k] - a[k]) / (next[0] - a[0]))
  return [component(1), component(2)]
}

export function foot(m: Move, i: number, t: number): XY {
  const [x, y] = runAt(m.runs[i], t)
  const left = i === 0 || m.id === 'save'
  return [x + (left ? -0.39 : 0.39) * sideOf(m), y - 0.38]
}

const radius = 0.15
function carry(m: Move, i: number, t: number, from: number, to: number): XYZ {
  const step = Math.sin(Math.PI * (t - from) / (to - from) * Math.round((to - from) * 2.4)) ** 2
  const [ahead, down] = foot(m, i, t + 0.13 * step)
  return [ahead, down, radius + step * 0.055]
}

export function ballAt(m: Move, t: number): XYZ {
  const { pass, receive, shoot, impact, target: [tx, ty, tz] } = m
  if (m.still && t < shoot)
    return [m.still[0], m.still[1], radius]
  const s = m.striker ?? 1
  const meet = m.meet ?? radius
  if (t < pass)
    return carry(m, 0, t, 0, pass)
  if (t < receive) {
    const [x, y] = foot(m, 0, pass)
    const [rx, ry] = foot(m, s, receive)
    // Off a first contact: to the keeper, the post or a defender, then loose to the shooter.
    if (m.via) {
      const [vx, vy, vz] = m.via.point
      if (t < m.via.at) {
        const u = (t - pass) / (m.via.at - pass)
        return [mix(x, vx, u), mix(y, vy, u), mix(radius, vz, u) + 0.35 * Math.sin(Math.PI * u)]
      }
      const u = (t - m.via.at) / (receive - m.via.at)
      return [mix(vx, rx, u), mix(vy, ry, u), mix(vz, meet, u) + 0.9 * Math.sin(Math.PI * u)]
    }
    const u = (t - pass) / (receive - pass)
    const progress = u * (1.17 - u * 0.17)
    return [mix(x, rx, progress), mix(y, ry, progress), mix(radius, meet, progress) + (m.loft ?? 0.16) * Math.sin(Math.PI * u)]
  }
  if (t < shoot)
    return carry(m, s, t, receive, shoot)
  if (t < impact) {
    const [x, y] = m.still ?? foot(m, s, shoot)
    const u = (t - shoot) / (impact - shoot)
    const drift = 4 * u * (1 - u)
    return [mix(x, tx, u) + drift * m.bend, mix(y, ty, u), mix(m.still ? radius : meet, tz, u) + drift * (m.lift ?? 0.69)]
  }
  const dt = t - impact
  const side = shotSide(m)
  if (m.id === 'goal') {
    if (dt < 0.135)
      return [tx + side * dt * 2.15, ty - dt * 9.7, tz - dt * 1.3]
    const s = dt - 0.135
    return [tx + side * (0.29 - 1.18 * (1 - Math.exp(-s * 1.85))), -1.31 + 1.08 * (1 - Math.exp(-s * 2.45)), bounce(tz - 0.1755, 0, s)]
  }
  const speed = (1 - Math.exp(-1.05 * dt)) / 1.05
  // A save is pushed out and behind; a shot off the post comes back out; a shot wide runs on behind the goal.
  if (m.id === 'save')
    return [tx + side * speed * 7, ty - speed * 4.8, bounce(tz, 2.5, dt)]
  // Held: into the keeper's arms and down with him.
  if (m.id === 'catch') {
    const fall = Math.min(1, dt * 2.2)
    return [tx - side * 0.25 * fall, ty, mix(tz, 0.42, fall * fall)]
  }
  // Off the bar or a block: back out, or on over the goal.
  if (m.id === 'bar' || m.id === 'block') {
    const out = m.out ?? (m.id === 'bar' ? 5 : 4)
    return [tx + side * speed * 0.9, ty + speed * out, bounce(tz, m.up ?? (m.id === 'bar' ? -1 : 1.4), dt)]
  }
  if (m.id === 'wide')
    return [tx + side * speed * 3.2, ty - speed * 8.5, bounce(tz, 0.4, dt)]
  return [tx + side * speed * 5.12, ty + speed * 7.86, bounce(tz, 1.33, dt)]
}

function bounce(z: number, vertical: number, dt: number): number {
  for (let n = 0; n < 5; n++) {
    const fall = (vertical + Math.sqrt(vertical * vertical + 19.62 * (z - radius))) / 9.81
    if (dt <= fall)
      return z + vertical * dt - 4.905 * dt * dt
    dt -= fall
    vertical = (9.81 * fall - vertical) * 0.52
    z = radius
  }
  return radius
}
export function beat(m: Move, t: number) {
  return t < m.pass ? 0 : t < m.shoot ? 1 : t < m.impact ? 2 : 3
}

import type { SnapshotPlayer } from '@ld/pixel-pitch-core'
import type { Paint, Project } from './camera'
import type { Move, XY } from './moves'
import { oval } from './camera'
import { attackersHome, attacks, diveSide, ease, foot, keeperX, kept, mix, runAt, sideOf, unit } from './moves'

const ink = '#111733'
// Shirt, shade, trim, shorts, socks. The badge colours fill the scoreboard.
export const kits = {
  Blue: { colours: ['#1b66ef', '#1335a5', '#58d7ff', '#f2fbff', '#b5d3f6'], badge: '#124cc7', text: 'white' },
  Red: { colours: ['#f33a50', '#9d1d46', '#ff9866', '#24284a', '#141637'], badge: '#c32146', text: 'white' },
  White: { colours: ['#f4f7ff', '#a9b5d8', '#ffffff', '#1d2552', '#141637'], badge: '#e9edf8', text: '#0b1028' },
  Green: { colours: ['#25b85c', '#137138', '#9df5a0', '#f2fbff', '#b5d3f6'], badge: '#178a45', text: 'white' },
}
export type KitName = keyof typeof kits
/** A strip as drawn: shirt, shade, trim, shorts and socks, and the scoreboard's badge and lettering. */
export interface Kit { colours: readonly string[], badge: string, text: string }
/** A replay of a saved match: the two clubs' own strips, short names and the score before the moment. */
export interface MatchLook {
  squad?: Array<SnapshotPlayer | undefined>
  home: Kit
  away: Kit
  /** Three letters each, attacking side first. */
  names: [string, string]
  /** The score as the moment begins, attacking side first. */
  score: [number, number]
}
// Presentation only. The play, timing and finish stay as authored. `match` replaces the preset strips and the
// scoreboard's names and score with a saved match's own.
/** The club's ground as a saved match had it: its name on the hoardings, and its projects on show (`report.decor`). */
export interface GroundLook {
  club: string
  /** The supporters' banner's words, across the front of the stand. */
  banner?: string
  /** The club flags' colours, flown in the crowd. */
  flags?: [string, string]
}
export interface Look { home: KitName, away: KitName, shadows: boolean, match?: MatchLook, ground?: GroundLook }
export const authoredLook: Look = { home: 'Blue', away: 'Red', shadows: true }
/** The strip of the attacking side (home) or the defending side, as this look draws it. */
export const kitOf = (look: Look, home: boolean): Kit => (look.match ? (home ? look.match.home : look.match.away) : kits[home ? look.home : look.away])
const gold = ['#ffc52c', '#d76c28', '#fffa80', '#272b55', '#161937']
const faces = [
  ['#e99858', '#a44d36', '#3c2340', '#7c4744'],
  ['#ac5c38', '#6f3129', '#181531', '#422535'],
  ['#ffbb80', '#c47244', '#a54727', '#ed7732'],
  ['#ffc08c', '#bf7247', '#e7a135', '#ffe888'],
  ['#814031', '#572438', '#18122b', '#403054'],
  ['#ffc487', '#c57446', '#422040', '#854047'],
]
const hairColours = ['#181531', '#e7a135', '#59332b', '#282032', '#a54727', '#c3c4d4']
function appearance(saved: SnapshotPlayer | undefined, fallback: number) {
  if (!saved)
    return faces[fallback % faces.length]
  const face = faces[[3, 2, 0, 1, 4][saved.sprite.skin] ?? 0]
  return [face[0], face[1], hairColours[saved.sprite.hairColour] ?? face[2], face[3]]
}
const numbers = ['7', '9', '3', '4', '8', '5']
const patterns: Record<string, string> = {
  1: '010110010010111',
  2: '111001111100111',
  3: '111001111001111',
  4: '101101111001001',
  5: '111100111001111',
  7: '111001010010010',
  8: '111101111101111',
  9: '111101111001111',
}

function block(c: Paint, x: number, y: number, w: number, h: number, colour: string) {
  c.fillStyle = colour
  c.fillRect(Math.round(x), Math.round(y), w, h)
}

// Square brush keeps limbs, socks and boots on the same pixel grid as the shirts.
function limb(c: Paint, a: XY, b: XY, w: number, colour: string) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))))
  for (let i = 0; i <= steps; i++)
    block(c, a[0] + dx * i / steps - w / 2, a[1] + dy * i / steps - w / 2, w, w, colour)
}

function head(c: Paint, face: string[], turn: number, back: boolean, style: number) {
  const [skin, shade, hair, light] = face
  block(c, -5, -10, 10, 10, ink)
  block(c, -6, -8, 12, 6, ink)
  block(c, -4, -8, 8, 7, shade)
  block(c, -4, -7, 8, 5, skin)
  block(c, -5, -5, 10, 2, skin)
  const look = Math.round(turn * 2)
  block(c, -5, -8, 10, back ? 6 : 3, hair)
  block(c, -4, -9, 8, 2, hair)
  block(c, -4, -8, 5, 1, light)
  if (style % 3 === 0) {
    block(c, -3, -11, 5, 4, ink)
    block(c, -2, -10, 4, 3, hair)
    block(c, -1, -10, 3, 1, light)
  }
  if (style % 3 === 1) {
    block(c, -5, -9, 10, 3, hair)
    block(c, -4, -10, 3, 2, hair)
    block(c, 1, -10, 2, 2, hair)
    block(c, -4, -9, 4, 1, light)
  }
  if (back) {
    block(c, -4, -4, 8, 2, hair)
    block(c, -4, -2, 8, 1, shade)
    if (Math.abs(turn) > 0.65) {
      const edge = turn < 0 ? -5 : 3
      block(c, edge, -6, 3, 5, skin)
      block(c, edge + (turn < 0 ? 0 : 2), -5, 1, 2, ink)
    }
    if (look && Math.abs(turn) <= 0.65)
      block(c, look > 0 ? 4 : -5, -5, 1, 3, skin)
  }
  else {
    for (const x of [-3, 1]) {
      block(c, x + look, -5, 2, 2, '#fff6dc')
      block(c, x + look + (look > 0 ? 1 : 0), -5, 1, 2, ink)
    }
    block(c, -1 + look, -2, 2, 1, shade)
  }
}

function shirt(c: Paint, kit: readonly string[], number: string, back: boolean, trim?: SnapshotPlayer['trim']) {
  block(c, -6, -10, 12, 9, ink)
  block(c, -5, -9, 10, 10, kit[1])
  block(c, -5, -9, 9, 8, kit[0])
  block(c, -5, -9, 10, 1, kit[2])
  block(c, -2, -9, 4, 1, '#fcf3d9')
  block(c, -5, -8, 1, 6, kit[2])
  block(c, -5, -1, 10, 1, kit[1])
  if (trim) {
    block(c, -5, -9, 10, 1, trim === 'keeper' ? '#fff' : '#ffda54')
    if (trim !== 'gold') {
      block(c, -5, -8, 1, 4, trim === 'goalscorer' ? '#d5e5ff' : '#ffda54')
      block(c, 4, -8, 1, 4, trim === 'goalscorer' ? '#d5e5ff' : '#ffda54')
    }
    if (trim === 'legend' || trim === 'champions' || trim === 'keeper')
      block(c, -5, -1, 10, 1, trim === 'champions' ? '#d5e5ff' : '#ffda54')
  }
  if (back) {
    const digits = patterns[number] ?? patterns['1']
    for (let i = 0; i < digits.length; i++) {
      if (digits[i] === '1')
        block(c, i % 3 - 1, Math.floor(i / 3) - 7, 1, 1, '#fffdeb')
    }
  }
  else {
    block(c, -4, -5, 8, 2, kit[1])
    block(c, 1, -7, 2, 2, '#fffddd')
  }
}

function arm(c: Paint, a: XY, elbow: XY, hand: XY, kit: readonly string[], face: string[], glove = false) {
  limb(c, a, elbow, 5, ink)
  limb(c, elbow, hand, 4, ink)
  limb(c, a, elbow, 3, kit[0])
  limb(c, elbow, hand, 2, glove ? kit[2] : face[0])
  block(c, elbow[0] - 1, elbow[1] - 1, 3, 1, '#fffbe8')
  block(c, hand[0] - 1, hand[1] - 1, 3, 3, face[0])
  if (glove) {
    block(c, hand[0] - 2, hand[1] - 2, 5, 5, ink)
    block(c, hand[0] - 2, hand[1] - 2, 4, 4, '#efffff')
    block(c, hand[0] - 2, hand[1] + 1, 4, 1, '#59d6ec')
  }
}

function leg(c: Paint, hip: XY, knee: XY, toe: XY, kit: readonly string[], face: string[], dir: number) {
  const seam: XY = [mix(hip[0], knee[0], 0.56), mix(hip[1], knee[1], 0.56)]
  limb(c, hip, knee, 5, ink)
  limb(c, knee, toe, 4, ink)
  limb(c, hip, knee, 3, face[0])
  limb(c, hip, seam, 4, kit[3])
  limb(c, knee, toe, 2, '#eef5ff')
  block(c, knee[0] - 1, knee[1], 3, 1, kit[0])
  block(c, toe[0] - 2 + dir, toe[1] - 1, 5, 3, ink)
  block(c, toe[0] - 1 + dir, toe[1] - 1, 3, 1, kit[2])
}

export function player(c: Paint, p: Project, m: Move, t: number, i: number, look = authoredLook) {
  const path = m.runs[i]
  const [x, y] = runAt(path, t)
  const [bx, by] = runAt(path, t - 0.08)
  const [ax, ay] = runAt(path, t + 0.08)
  const speed = Math.hypot(ax - bx, ay - by) / 0.16
  const stride = unit(speed / 2.75)
  const a = p(x, y)
  const scale = a.s / 16.5
  const horizontal = (ax - bx - 0.2 * (ay - by)) / (0.16 * speed + 0.001)
  const home = attacks(i) === attackersHome(m)
  const kit = i === 8 ? gold : kitOf(look, home).colours
  const identity = m.id === 'post' && i < 2 ? 1 - i : i
  const saved = look.match?.squad?.[i]
  const face = appearance(saved, identity)
  const kickAt = i === 0 ? m.pass : i === (m.striker ?? 1) ? m.shoot : -2
  const before = ease(t, kickAt - 0.3, kickAt - 0.09) * (1 - ease(t, kickAt - 0.09, kickAt))
  const strike = ease(t, kickAt - 0.09, kickAt) * (1 - ease(t, kickAt + 0.06, kickAt + 0.39))
  const kickSide = (i === 0 || m.id === 'save' ? -1 : 1) * sideOf(m)
  const reaction = ease(t, m.impact + 0.16 + i * 0.04, m.impact + 0.55 + i * 0.04)
  const cheer = reaction * Number(m.id === 'goal' ? attacks(i) : (kept(m) || m.id === 'block') && i === 3)
  const rue = reaction * Number(m.id !== 'goal' && i === 1)
  const marking = (i === 2 || i === 3) && t < m.shoot + 0.11
  const back = !marking && (ay <= by + 0.025 || rue > 0) && !(cheer > 0 && i === 1)
  const turn = Math.max(-1, Math.min(1, horizontal * 1.3 + kickSide * strike * 0.42))
  const period = 0.51 + (i * 7 % 5) * 0.025
  const cycle = (t - kickAt) / period + 0.1 + (i > 1 ? i * 0.33 : 0)
  const bob = Math.cos(cycle * Math.PI * 4) * stride * 1.13
  const jump = i === 1 && m.id === 'goal' ? Math.max(0, 1 - ((t - 5) / 0.29) ** 2) * 8 : 0
  c.save()
  c.translate(Math.round(a.x), Math.round(a.y))
  c.scale(scale, scale)
  c.translate(0, -jump)
  const hip = -10 + bob + before
  for (const side of [-1, 1]) {
    const phase = cycle + (side === kickSide ? 0 : 0.5)
    const u = phase - Math.floor(phase)
    const swing = ease(u, 0.34, 1)
    const lift = u < 0.34 ? 0 : Math.sin((u - 0.34) * Math.PI / 0.66)
    // The support foot holds its ground until toe-off. The other leg folds and swings through.
    const plant = p(...runAt(path, t + period * (0.17 - u + swing)))
    let fx = (plant.x - a.x) / scale + side * 2.7
    let fy = (plant.y - a.y) / scale - 1 - lift * 5.2 * stride
    if (side === kickSide && i < 2) {
      const contact = p(...foot(m, i, kickAt), 0.1)
      fx = mix(fx, -kickSide * 4, before)
      fy -= before * 6
      fx = mix(fx, (contact.x - a.x) / scale + kickSide * ease(t, kickAt, kickAt + 0.19) * 6, strike)
      fy = mix(fy, (contact.y - a.y) / scale - ease(t, kickAt, kickAt + 0.16) * 6, strike)
    }
    const knee: XY = [fx / 2 + side * 1.62 + horizontal * (1.2 + lift * 2.9), (fy + hip) / 2 - lift * stride * 2]
    leg(c, [side * 2.5, hip], knee, [fx, fy], kit, face, Math.sign(horizontal) || side)
  }
  c.translate(0, hip)
  c.rotate(0.19 * turn * stride - kickSide * 0.15 * strike)
  block(c, -5, -1, 10, 4, ink)
  block(c, -4, 0, 8, 2, kit[3])
  for (const side of [-1, 1]) {
    const swing = side * kickSide * Math.cos((cycle - 0.33) * Math.PI * 2) * stride
    const out = Math.max(cheer, strike * 0.8, before * 0.7)
    const exLean = swing * (0.9 - Math.abs(horizontal))
    let ex = side * (6 + stride + out * 3 + exLean)
    let ey = -4 + swing * 3 - 6 * cheer
    let hx = ex + side * (0.6 + out * 3) - swing * 3 * horizontal
    let hy = ey + 3 - 5 * Math.max(0, swing) - out * 4 - cheer * (i === 0 ? 4 : 0)
    ex = mix(ex, side * 9, rue)
    ey = mix(ey, -11, rue)
    hx = mix(hx, side * 4, rue)
    hy = mix(hy, -18, rue)
    arm(c, [side * 4, -8], [ex, ey], [hx, hy], kit, face)
  }
  shirt(c, kit, saved ? String(saved.shirt) : numbers[identity % numbers.length], back, saved?.trim)
  c.translate(turn * 1.4, -9 + rue)
  head(c, face, turn, back, saved?.sprite.hairStyle ?? identity)
  c.restore()
}

export function shadow(c: Paint, p: Project, x: number, y: number, fallen = 0) {
  const a = p(x, y)
  oval(c, a.x + 3, a.y, a.s * (0.51 + fallen * 0.48), a.s * 0.17, '#06253768')
  oval(c, a.x, a.y, a.s * (0.32 + fallen * 0.48), a.s * 0.095, '#061d315c')
}

export function keeper(c: Paint, p: Project, m: Move, t: number, shadows = true, saved?: SnapshotPlayer) {
  const face = appearance(saved, 3)
  const { impact, target } = m
  const side = diveSide(m)
  const delay = m.id === 'goal' ? 0.14 : 0
  // A blocked shot never reaches him: he sets himself, and stays up.
  const dive = ease(t, impact - 0.43 + delay, impact + delay) * (m.id === 'block' ? 0.15 : 1)
  const fall = ease(t, impact + delay, impact + 0.47 + delay)
  const recover = ease(t, impact + 1.01, impact + 1.91)
  const load = ease(t, m.shoot - 0.24, impact - 0.44) * (1 - dive)
  const stretch = dive * (1 - recover)
  const x = keeperX(m, t)
  const ground = p(x, 0.92)
  const contact = p(...target)
  const scale = ground.s / 16.5
  const reach = kept(m) ? contact.x : p(m.keeperReach ?? side * 2.53, 0.92).x
  const vertical = kept(m) ? contact.y : p(0, 0.92, 1.44).y
  // Rotate round the hips, matching the raised glove to the shot at full extension.
  const angle = side * (1.29 * dive + 0.23 * fall) * (1 - recover * 0.89)
  const endX = reach - side * (Math.sin(1.29) * 25 + Math.cos(1.29) * 4) * scale
  const endY = vertical + (Math.cos(1.29) * 25 - Math.sin(1.29) * 4) * scale
  const hipX = mix(ground.x, endX, dive) + side * scale * (fall * 8 - recover * 2)
  const landing = p((hipX - ground.x) / ground.s + x, 0.92)
  const hipY = mix(mix(ground.y - (9 - 3 * load) * scale, endY, dive), landing.y - (4 + 2 * recover) * scale, fall)
  if (shadows)
    shadow(c, p, (hipX - ground.x) / ground.s + x, 0.92, stretch)
  c.save()
  c.translate(hipX, hipY)
  c.scale(scale, scale)
  c.rotate(angle)
  for (const sign of [-1, 1]) {
    const knee: XY = [sign * (5 - 3 * stretch), 3]
    leg(c, [sign * 2, 0], knee, [sign * (6 - 4 * stretch), 8 - 3 * load + sign * side * dive * 2 - recover * 3], gold, face, sign)
    const raised = stretch * (1 - fall * 0.32)
    const ex = sign * mix(8, 7, raised)
    const ey = mix(-4, -15, raised)
    const hx = sign * mix(10, 4, raised)
    const hy = mix(-3, sign === side ? -25 : -22, raised)
    arm(c, [sign * 4, -8], [ex, ey], [hx, hy], gold, face, true)
  }
  shirt(c, gold, '1', false, saved?.trim)
  c.translate(0, -9)
  head(c, face, side, false, saved?.sprite.hairStyle ?? 3)
  c.restore()
}

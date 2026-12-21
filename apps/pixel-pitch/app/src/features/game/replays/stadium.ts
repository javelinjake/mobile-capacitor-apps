import type { Paint, Project } from './camera'
import type { Move, XY, XYZ } from './moves'
import type { GroundLook } from './players'
import { H, line, oval, point, poly, projectLine, W } from './camera'
import { BAR, ease, POST } from './moves'

// Repeatable flecks and seats, sampled from their index so seeking never changes the crowd.
const noise = (index: number) => ((Math.imul(index * 8759, 16777619) ^ Math.imul(index, 34237)) >>> 0) / 4294967296

function rect(c: Paint, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
const shirts = ['#e6edff', '#389eee', '#3e63d9', '#f6bd47', '#ed5262', '#303286', '#8290d4', '#2b58c3']
const skin = ['#d48a5b', '#f8c698', '#b87251', '#9d593d']
const strips = new Map<string, HTMLCanvasElement>()

function stand(frame: number, ground?: GroundLook) {
  const key = `${frame}|${ground?.club ?? ''}|${ground?.banner ?? ''}|${ground?.flags?.join(',') ?? ''}`
  const cached = strips.get(key)
  if (cached)
    return cached
  const strip = document.createElement('canvas')
  strip.width = 840
  strip.height = 150
  const c = strip.getContext('2d')!
  rect(c, 0, 0, 840, 150, '#11143a')
  for (let i = 0; i < 110; i++) {
    const x = i * 8
    const y = 10 + Math.floor(noise(i + 23) * 32)
    rect(c, x, y, 9, 43, '#242252')
    for (let j = 0; j < 8; j++)
      rect(c, x + j % 2 * 4, y + Math.floor(j / 2) * 6, 2, 3, noise(i * 23 + j) < 0.4 ? '#ffae6b' : '#514894')
  }
  rect(c, 0, 46, 840, 7, '#354587')
  rect(c, 0, 46, 840, 2, '#90bdea')
  for (let row = 0; row < 9; row++) {
    const level = 54 + row * 9
    rect(c, 0, level + 8, 840, 3, '#29346a')
    for (let seat = 0; seat < 105; seat++) {
      const index = row * 105 + seat
      const x = seat * 8 + (row % 2) * 3
      const y = level - (noise(index * 5 + 34) > 0.72 ? 2 : 0) - ((frame + index * 7) % 5 === 1 ? 1 : 0)
      if (seat % 19 <= 1) {
        rect(c, x, level + 4, 8, 3, '#485693')
        continue
      }
      const color = shirts[Math.floor(noise(index * 19 + 53) * shirts.length)]
      const face = skin[Math.floor(noise(index * 21 + 17) * skin.length)]
      rect(c, x, y + 4, 7, 6, color)
      rect(c, x + 4, y + 4, 2, 6, '#14225355')
      rect(c, x + 1, y, 5, 5, face)
      rect(c, x + 1, y - 1, 5, 2, index % 4 ? '#301e35' : '#f0b337')
      if (noise(index * 3 + 31) > 0.69) {
        for (const side of [-1, 1]) {
          rect(c, x + 3 + side * 4, y + 1, 2, 5, color)
          rect(c, x + 3 + side * 4, y - frame % 2, 2, 2, face)
        }
      }
    }
  }
  rect(c, 0, 46, 840, 94, '#0d195451')
  for (let i = 0; i < 14; i++) {
    const x = i * 65 + 3
    const y = i % 2 ? 120 : 97
    line(c, [x, y], [x - 5, y - 29], '#c7ceee', 1.5)
    for (let j = 0; j < 22; j++) {
      const up = Math.round(2 * Math.sin(j * 0.23 + frame * 1.57 + i))
      const col = ground?.flags ? ground.flags[i % 2]! : i % 3 === 2 ? '#f13c60' : '#3189ff'
      rect(c, x - 5 + j, y - 29 + up, 1, 13, col)
      rect(c, x - 5 + j, y - 25 + up, 1, 4, '#e3f5ff')
    }
  }
  for (let x = 0; x < 840; x += 192) {
    rect(c, x, 130, 192, 20, '#14173f')
    rect(c, x + 1, 131, 93, 17, '#ffcf37')
    rect(c, x + 96, 131, 95, 17, '#2041ad')
    c.font = '17px "Jersey 10", monospace'
    c.fillStyle = '#151936'
    c.fillText('PIXEL PITCH', x + 12, 144, 74)
    c.fillStyle = '#f6fbff'
    c.fillText(ground ? ground.club.toUpperCase() : 'HARBOUR TOWN', x + 108, 144, 75)
    rect(c, x, 148, 192, 2, '#090e2e')
  }
  // The supporters' banner, on every other board along the front.
  if (ground?.banner) {
    for (let x = 192; x < 840; x += 384) {
      rect(c, x, 130, 192, 20, '#14173f')
      rect(c, x + 1, 131, 190, 17, ground.flags?.[0] ?? '#f6f1df')
      c.font = '15px "Jersey 10", monospace'
      c.fillStyle = ground.flags ? '#f6fbff' : '#151936'
      c.fillText(ground.banner.toUpperCase(), x + 6, 144, 180)
      rect(c, x, 148, 192, 2, '#090e2e')
    }
  }
  strips.set(key, strip)
  return strip
}

function crowd(c: Paint, p: Project, t: number, ground?: GroundLook) {
  const a = p(-16, -4.4)
  const b = p(16, -4.4)
  const slope = (b.y - a.y) / (b.x - a.x)
  const y = a.y - a.x * slope
  const left = Math.round(-172 + (p(0, 0).x - 260) * 0.68)
  c.save()
  c.setTransform(1, slope, 0, 1, 0, y)
  c.drawImage(stand(Math.floor(t * 5) % 4, ground), left, -150)
  for (const x of [left + 237, left + 578]) {
    const h = -73
    rect(c, x - 4, h, 8, 49, '#13234c')
    rect(c, x - 22, h - 11, 44, 21, '#668dcd')
    for (let i = 0; i < 21; i++)
      rect(c, x - 20 + i % 7 * 6, h - 9 + Math.floor(i / 7) * 6, 5, 5, '#fffde0')
    const halo = c.createRadialGradient(x, h, 0, x, h, 66)
    halo.addColorStop(0, '#eeffffcc')
    halo.addColorStop(0.4, '#8ddcfd55')
    halo.addColorStop(1, '#7ebeff00')
    c.fillStyle = halo
    c.fillRect(x - 66, h - 66, 132, 132)
  }
  c.restore()
}

const chalk = '#d0ffdfcd'
export function stadium(c: Paint, p: Project, m: Move, t: number, ground?: GroundLook) {
  c.fillStyle = '#156a50'
  c.fillRect(0, 0, W, H)
  for (let i = -4; i < 11; i++) {
    const y = i * 2.4
    poly(c, [point(p(-26, y)), point(p(26, y)), point(p(26, y + 2.42)), point(p(-26, y + 2.42))], i % 2 ? '#159261' : '#20a566')
  }
  for (let i = 1; i < 1250; i++) {
    const { x, y } = p(noise(i * 41) * 33 - 16, noise(i * 7) * 19 - 4)
    if (x > 0 && x < W && y < H)
      rect(c, x, y, 1 + i % 2, 1, i % 3 ? '#0b6e473f' : '#aaffad4a')
  }
  const mark = (a: XY, b: XY) => line(c, point(p(...a)), point(p(...b)), chalk, 1.65)
  mark([-22, 0], [22, 0])
  for (const [width, depth] of [[8.1, 6.6], [4.7, 2.4]]) {
    mark([-width, 0], [-width, depth])
    mark([-width, depth], [width, depth])
    mark([width, depth], [width, 0])
  }
  const spot = p(0, 5)
  oval(c, spot.x, spot.y, 2.8, 1.55, chalk)
  for (let i = -14; i < 14; i++) {
    const arc = (j: number): XY => [Math.sin(j / 14) * 3.03, 5 + Math.cos(j / 14) * 3.03]
    mark(arc(i), arc(i + 1))
  }
  const light = c.createRadialGradient(250, 165, 44, 250, 174, 289)
  light.addColorStop(0, '#a2ec4926')
  light.addColorStop(1, '#02183384')
  c.fillStyle = light
  c.fillRect(0, 0, W, H)
  crowd(c, p, t, ground)
  net(c, p, m, t)
}

// Rear mesh bows away from the goal at the strike and springs back. Draw the
// uprights separately, so the ball can pass behind a post or crossbar.
function net(c: Paint, p: Project, m: Move, t: number) {
  const impact = t - m.impact
  const bulge = m.id === 'goal' ? ease(impact, 0.09, 0.14) * Math.exp(-Math.max(0, impact - 0.15) * 6) * Math.cos(16 * (impact - 0.14)) : 0
  const knot = (x: number, h: number): XYZ => [x, -1.18 - 0.64 * bulge * Math.exp(-((x - 2.8) ** 2 + (h - 1.7) ** 2)), h]
  const mesh = (a: XYZ, b: XYZ) => projectLine(c, p, a, b, '#c7f9fa99', 0.68)
  const rear = (x: number, z: number) => point(p(...knot(x, z)))
  poly(c, [rear(-POST, 0), rear(POST, 0), rear(POST, BAR), rear(-POST, BAR)], '#0b1e37ad')
  poly(c, [point(p(-POST, 0)), point(p(POST, 0)), rear(POST, 0), rear(-POST, 0)], '#08113364')
  for (let i = -14; i <= 14; i++) {
    const x = POST * i / 14
    mesh([x, 0, BAR], knot(x, BAR))
    mesh(knot(x, 0), knot(x, BAR))
  }
  for (let j = 0; j <= 11; j++) {
    const z = BAR * j / 11
    mesh(knot(-POST, z), knot(POST, z))
    for (const x of [-POST, POST])
      mesh([x, 0, z], knot(x, z))
  }
  for (let j = 0; j < 6; j++) {
    const y = -1.18 * j / 5
    mesh([-POST, y, BAR], [POST, y, BAR])
    for (const x of [-POST, POST])
      mesh([x, y, 0], [x, y, BAR])
  }
}

export function frame(c: Paint, p: Project) {
  const parts: XYZ[] = [[-POST, 0, 0], [-POST, 0, BAR], [POST, 0, BAR], [POST, 0, 0]]
  for (const [color, w] of [['#102541', 4.3], ['#c5d6f9', 3.5], ['#ffffff', 2.2]] as const) {
    for (let i = 1; i < parts.length; i++)
      projectLine(c, p, parts[i - 1], parts[i], color, w)
  }
}

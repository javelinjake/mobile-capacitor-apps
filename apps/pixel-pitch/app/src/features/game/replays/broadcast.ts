import type { Paint, Project } from './camera'
import type { Finish, Move } from './moves'
import type { Look } from './players'
import { drawBall } from '../lib/pixel-sprite'
import { camera, H, line, oval, point, poly, W } from './camera'
import { ballDepth } from './contacts'
import { ballAt, BAR, ease, kept, runAt } from './moves'
import { authoredLook, keeper, kitOf, player, shadow } from './players'
import { frame, stadium } from './stadium'

/** The banner at the end of each kind of play. */
const BANNER: Record<Finish, string> = { goal: 'GOAL!', save: 'SAVED!', catch: 'SAVED!', post: 'OFF THE POST!', bar: 'OFF THE BAR!', block: 'BLOCKED!', wide: 'WIDE!' }

// Radius in canvas pixels. Never smaller than four so the ball stays readable far away.
export const ballRadius = (scale: number) => Math.max(4, Math.round(scale * 0.193))

function football(c: Paint, p: Project, m: Move, t: number) {
  const spot = p(...ballAt(m, t))
  const r = ballRadius(spot.s)
  if ((t >= m.shoot && t < m.impact) || (t > m.pass && t < m.receive)) {
    for (let i = 3; i > 0; i--) {
      const from = p(...ballAt(m, t - i * 0.024))
      line(c, point(from), point(spot), '#fffbd734', 5 - i)
    }
  }
  drawBall(c, Math.round(spot.x), Math.round(spot.y), r, t * 22)
  if ((m.id === 'save' || m.id === 'post' || m.id === 'bar' || m.id === 'block') && t > m.impact && t < m.impact + 0.22) {
    const burst = (t - m.impact) / 0.22
    const { x, y } = p(...m.target)
    for (let n = 0; n < 8; n++) {
      const ray = n * Math.PI / 4
      const dx = Math.cos(ray)
      const dy = Math.sin(ray)
      const d = 6 + burst * 12
      line(c, [x + dx * d, y + dy * d], [x + dx * (d + 6 * (1 - burst)), y + dy * (d + 6 * (1 - burst))], '#fff999', 1.6)
    }
  }
}

function score(c: Paint, m: Move, t: number, look: Look) {
  const [before, against] = look.match?.score ?? [m.id === 'goal' ? 0 : 1, 0]
  const home = before + (m.id === 'goal' && t >= m.impact ? 1 : 0)
  const [homeName, awayName] = look.match?.names ?? ['HAR', 'EMB']
  const homeKit = kitOf(look, true)
  const awayKit = kitOf(look, false)
  c.textAlign = 'center'
  c.font = '17px "Jersey 10", monospace'
  const panel = (x: number, w: number, color: string, text: string, foreground = 'white') => {
    c.fillStyle = color
    c.fillRect(x, 10, w, 20)
    c.fillStyle = foreground
    c.fillText(text, x + w / 2, 25, w - 6)
  }
  c.fillStyle = '#0c1233'
  c.fillRect(9, 9, 137, 23)
  panel(10, 35, homeKit.badge, homeName, homeKit.text)
  panel(45, 33, '#fffef1', `${home}–${against}`, '#0b1028')
  panel(78, 35, awayKit.badge, awayName, awayKit.text)
  panel(113, 32, '#101333', `${m.minute}′`, '#ffdc55')
  panel(404, 66, '#0c1235e6', 'REPLAY')
  c.fillStyle = '#ff5265'
  c.fillRect(409, 17, 5, 5)
  if (t > m.impact + 0.15) {
    const label = BANNER[m.id] === 'WIDE!' && m.target[2] > BAR ? 'OVER!' : BANNER[m.id]
    const color = m.id === 'goal' ? '#ffda40' : kept(m) ? '#6fecff' : '#ffab52'
    const w = m.id === 'post' || m.id === 'bar' ? 121 : 79
    c.fillStyle = '#0d1236'
    c.fillRect(10, 227, w + 57, 33)
    c.fillStyle = color
    c.fillRect(10, 227, w, 30)
    c.fillStyle = '#0e1437'
    c.font = '27px "Jersey 10", monospace'
    c.fillText(label, 10 + w / 2, 249, w - 8)
    c.fillStyle = '#ffffff'
    c.font = '19px "Jersey 10", monospace'
    c.fillText(m.player, 10 + w + 28, 248, 48)
  }
}

export function drawReplay(c: Paint, m: Move, t: number, look = authoredLook) {
  c.imageSmoothingEnabled = false
  const p = camera(m, t)
  stadium(c, p, m, t, look.ground)
  const [x, y, z] = ballAt(m, t)
  const a = p(x, y)
  const positions = m.runs.map(path => runAt(path, t))
  if (look.shadows) {
    positions.forEach(([x, y]) => shadow(c, p, x, y))
    oval(c, a.x + z * 2, a.y, a.s * 0.21, a.s * 0.085, `rgba(0,19,32,${0.6 / (1 + z * 0.85)})`)
  }

  const objects = positions.map(([x, y], i) => ({ depth: p(x, y).s, draw: () => player(c, p, m, t, i, look) }))
  objects.push({ depth: p(0, 0.92).s, draw: () => keeper(c, p, m, t, look.shadows, look.match?.squad?.[9]) })
  objects.push({ depth: p(0, 0).s, draw: () => frame(c, p) })
  objects.push({ depth: ballDepth(p, m, t), draw: () => football(c, p, m, t) })
  objects.sort((a, b) => a.depth - b.depth).forEach(o => o.draw())

  const receiver = t >= m.pass + 0.12 ? (m.striker ?? 1) : 0
  const at = p(...positions[receiver])
  if (t < m.shoot + 0.12) {
    const top = at.y - 2.09 * at.s
    const x = at.x
    poly(c, [[x - 6, top - 7], [x + 6, top - 7], [x, top + 1]], '#151433')
    poly(c, [[x - 4, top - 6], [x + 4, top - 6], [x, top - 1]], '#ffdf30')
  }
  if (m.id === 'goal' && t > m.impact + 0.25) {
    const u = t - m.impact - 0.25
    c.globalAlpha = 1 - ease(u, 1.8, 2.3)
    for (let i = 0; i < 65; i++) {
      const side = i % 2 ? 1 : -1
      const pos = (i * 37 + i * i * 7) % 97
      const x = W / 2 + side * (W / 2 - u * (pos + 36))
      const y = H - (193 + (i * 43) % 184) * u + (150 + i % 9 * 4) * u * u
      c.fillStyle = ['#fffcd8', '#ffcf33', '#78f8ff', '#2579ff'][i % 4]
      c.fillRect(Math.round(x), Math.round(y), 3, 2 + (i % 3))
    }
    c.globalAlpha = 1
  }
  score(c, m, t, look)
}

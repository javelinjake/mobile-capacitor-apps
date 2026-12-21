/**
 * The club's grounds, drawn side on in pixels: one plot for each building, on a strip of grass behind the stadium.
 * A building grows with its level (wider, a floor every level or two, more windows), wears the club's colour on its
 * roof and has a sign of what it is. A plot not open yet is fenced off; an open one not built is bare earth. Pure
 * layout, so it can be tested; `GroundsPicture` draws it.
 */
export interface ArtRect {
  key: string
  x: number
  y: number
  w: number
  h: number
  fill: string
}

export const PLOT_W = 16
export const PLOT_H = 20
/** The top of the grass, in a plot. */
export const GROUND_Y = 17

const WALL: Record<string, string> = { physio: '#e8eef2', training: '#cfe3c1', office: '#d9d4c7', academy: '#f2e2c4', tactics: '#dcd6ee' }
const SIGN: Record<string, string> = { physio: '#e2483d', training: '#2f7a37', office: '#3f7fd6', academy: '#ffd23f', tactics: '#7a4fd6' }
const WINDOW = '#7fc8f8'
const DOOR = '#5a3a22'
const DARK = '#1b1f3b'

/** How big a building is at a level: a little wider each level, a floor every other level (three at most). */
export function buildingSize(level: number) {
  const w = Math.min(PLOT_W - 2, 6 + 2 * level)
  const floors = Math.min(3, Math.ceil(level / 2))
  return { w, h: 3 + 3 * floors }
}

/** A plot with its building at `level` (0 for bare earth), in plot coordinates. */
export function plotRects(id: string, level: number, kit: readonly [string, string]): ArtRect[] {
  if (level <= 0)
    return [{ key: 'earth', x: 2, y: GROUND_Y - 1, w: PLOT_W - 4, h: 1, fill: '#7a5230' }, { key: 'post', x: PLOT_W - 4, y: GROUND_Y - 5, w: 1, h: 4, fill: DOOR }, { key: 'board', x: PLOT_W - 6, y: GROUND_Y - 6, w: 5, h: 2, fill: '#f4f4f4' }]
  const { w, h } = buildingSize(level)
  const x = Math.floor((PLOT_W - w) / 2)
  const y = GROUND_Y - h
  const rects: ArtRect[] = [
    { key: 'wall', x, y, w, h, fill: WALL[id] ?? '#d9d4c7' },
    { key: 'roof', x: x - 1, y: y - 1, w: w + 2, h: 1, fill: kit[0] },
    { key: 'door', x: x + Math.floor(w / 2) - 1, y: GROUND_Y - 2, w: 2, h: 2, fill: DOOR },
  ]
  // A row of windows on each floor, one every three pixels, missing where the door is.
  for (let floor = 0; floor < Math.floor(h / 3); floor++) {
    const wy = y + 1 + floor * 3
    for (let wx = x + 1; wx + 1 < x + w; wx += 3) {
      if (wy + 1 >= GROUND_Y - 2 && Math.abs(wx - (x + Math.floor(w / 2) - 1)) < 2)
        continue
      rects.push({ key: `window-${floor}-${wx}`, x: wx, y: wy, w: 1, h: 1, fill: WINDOW })
    }
  }
  // The sign on the roof: a red cross for the Physio Room, a goal for the Training Ground, a desk for the office, a
  // ball for the academy.
  const sign = SIGN[id] ?? kit[1]
  const sx = x + w - 4
  rects.push({ key: 'sign-back', x: sx - 1, y: y - 5, w: 5, h: 4, fill: '#f4f4f4' })
  if (id === 'training')
    rects.push({ key: 'sign-bar', x: sx, y: y - 4, w: 3, h: 1, fill: sign }, { key: 'sign-l', x: sx, y: y - 3, w: 1, h: 1, fill: sign }, { key: 'sign-r', x: sx + 2, y: y - 3, w: 1, h: 1, fill: sign })
  else if (id === 'office')
    rects.push({ key: 'sign-top', x: sx, y: y - 4, w: 3, h: 1, fill: sign }, { key: 'sign-leg', x: sx + 1, y: y - 3, w: 1, h: 1, fill: sign })
  else if (id === 'academy')
    rects.push({ key: 'sign-ball', x: sx, y: y - 4, w: 3, h: 2, fill: sign }, { key: 'sign-dot', x: sx + 1, y: y - 4, w: 1, h: 1, fill: DARK })
  else
    rects.push({ key: 'sign-v', x: sx + 1, y: y - 4, w: 1, h: 2, fill: sign }, { key: 'sign-h', x: sx, y: y - 3, w: 3, h: 1, fill: sign })
  return rects
}

/** A plot not open yet: a fence along the front. */
export function lockedRects(): ArtRect[] {
  const rects: ArtRect[] = [{ key: 'rail', x: 1, y: GROUND_Y - 3, w: PLOT_W - 2, h: 1, fill: '#8a8f9e' }]
  for (let x = 1; x < PLOT_W - 1; x += 3)
    rects.push({ key: `post-${x}`, x, y: GROUND_Y - 4, w: 1, h: 4, fill: '#8a8f9e' })
  return rects
}

/** Scaffolding round a building going up to `level`: poles and boards in hazard colours. */
export function scaffoldRects(level: number): ArtRect[] {
  const { w, h } = buildingSize(level)
  const x = Math.floor((PLOT_W - w) / 2) - 1
  const y = GROUND_Y - h - 1
  const rects: ArtRect[] = [
    { key: 'pole-l', x, y, w: 1, h: h + 1, fill: '#ffd23f' },
    { key: 'pole-r', x: x + w + 1, y, w: 1, h: h + 1, fill: '#ffd23f' },
  ]
  for (let by = y + 2; by < GROUND_Y; by += 3)
    rects.push({ key: `board-${by}`, x, y: by, w: w + 2, h: 1, fill: DARK })
  return rects
}

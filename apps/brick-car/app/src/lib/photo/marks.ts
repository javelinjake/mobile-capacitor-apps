export interface Circle {
  x: number
  y: number
  r: number
}

/** What the player has shown us in the picture: a box round the car, and its two wheels, left then right. Pixels. */
export interface Marks {
  frame: { left: number, right: number, top: number, bottom: number }
  wheels: readonly [Circle, Circle]
}

/** Marks for the same picture at another size. */
export function scaleMarks({ frame, wheels }: Marks, by: number): Marks {
  const circle = ({ x, y, r }: Circle): Circle => ({ x: x * by, y: y * by, r: r * by })
  return { frame: { left: frame.left * by, right: frame.right * by, top: frame.top * by, bottom: frame.bottom * by }, wheels: [circle(wheels[0]), circle(wheels[1])] }
}

/**
 * Where a pixel is as the car sees it: how far along from the left wheel, and how far up from the line through both.
 * The phone is never held quite level, and this takes that out.
 */
export function groundLine({ wheels: [a, b] }: Marks): (x: number, y: number) => { along: number, up: number } {
  const base = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
  const [dx, dy] = [(b.x - a.x) / base, (b.y - a.y) / base]
  return (x, y) => ({ along: (x - a.x) * dx + (y - a.y) * dy, up: (x - a.x) * dy - (y - a.y) * dx })
}

/** And back: the pixel that is this far along and up. */
export function fromGroundLine({ wheels: [a, b] }: Marks): (along: number, up: number) => { x: number, y: number } {
  const base = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
  const [dx, dy] = [(b.x - a.x) / base, (b.y - a.y) / base]
  return (along, up) => ({ x: a.x + along * dx + up * dy, y: a.y + along * dy - up * dx })
}

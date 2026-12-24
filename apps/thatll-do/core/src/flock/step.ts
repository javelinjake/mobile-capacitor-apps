import type { Squares } from './neighbours'
import type { Field, Flock } from './types'
import { keepClearOfCar, stepCar } from './car'
import { canSee, holdBack, isInGate, nearestWay, wayAt, wayTo } from './crossings'
import { pushOutOfBushes, stepDog } from './dog'
import { countHome } from './flock'
import { columnOf, rowOf, sortIntoSquares } from './neighbours'
import { CAR, FLOCK, GROUND, KINDS } from './numbers'

/** What one sheep makes of the sheep round it. Reused for every sheep, so nothing is thrown away. */
const around = { fx: 0, fy: 0, x: 0, y: 0, vx: 0, vy: 0, weight: 0, fright: 0 }
/** The push on the sheep being moved. */
const push = { x: 0, y: 0 }
/** The sheep being moved. */
const body = { x: 0, y: 0 }

/** Whether two sheep could walk to each other, rather than being either side of a wall. */
function canMeet(flock: Flock, field: Field, i: number, j: number): boolean {
  for (const crossing of field.crossings) {
    if ((flock.y[i] > crossing.y) !== (flock.y[j] > crossing.y) && !wayAt(crossing, flock.x[i]) && !wayAt(crossing, flock.x[j]))
      return false
  }
  return true
}

/** Adds up a sheep's neighbours: where they are, where they are going, and how frightened they are. */
function lookAround(flock: Flock, field: Field, squares: Squares, i: number) {
  const { x, y, vx, vy, home, kind, fright } = flock
  around.fx = around.fy = around.x = around.y = around.vx = around.vy = around.weight = around.fright = 0
  const { columns, rows, first, next } = squares
  const column = columnOf(squares, x[i])
  const row = rowOf(squares, y[i])
  const hasCrossings = field.crossings.length > 0
  for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
    for (let c = Math.max(0, column - 1); c <= Math.min(columns - 1, column + 1); c++) {
      for (let j = first[r * columns + c]; j >= 0; j = next[j]) {
        if (j === i || home[j] !== home[i])
          continue
        let ex = x[i] - x[j]
        let ey = y[i] - y[j]
        let square = ex * ex + ey * ey
        if (square > FLOCK.near * FLOCK.near || (hasCrossings && !canMeet(flock, field, i, j)))
          continue
        if (square === 0) {
          // On the very same spot there is no "away". Each picks its own way out, or they would stick for ever.
          ex = Math.cos(i * 2.4) * 0.01
          ey = Math.sin(i * 2.4) * 0.01
          square = ex * ex + ey * ey
        }
        const away = Math.sqrt(square)
        if (away < FLOCK.personal) {
          const shove = (FLOCK.personal - away) / FLOCK.personal * 520
          around.fx += ex / away * shove
          around.fy += ey / away * shove
        }
        const { lead } = KINDS[kind[j]]
        around.x += x[j] * lead
        around.y += y[j] * lead
        around.vx += vx[j] * lead
        around.vy += vy[j] * lead
        around.weight += lead
        around.fright += fright[j] * lead
      }
    }
  }
}

function pushFromHedges(field: Field, x: number, y: number) {
  const { hedge } = GROUND
  if (x < hedge)
    push.x += (hedge - x) * 14
  if (x > field.width - hedge)
    push.x -= (x - field.width + hedge) * 14
  if (y > field.height - hedge)
    push.y -= (y - field.height + hedge) * 14
  // The same once they are past a wall or a stream, so the dog can follow them through and get behind.
  for (const crossing of field.crossings) {
    const past = crossing.y - crossing.half - y
    if (past > -crossing.half && past < hedge && !wayAt(crossing, x))
      push.y -= (hedge - past) * 14
  }
}

/** A sheep on its own gets nervous, and walks back towards the rest. */
function pushToTheRest(field: Field, x: number, y: number, middle: { x: number, y: number }) {
  const to = field.crossings.length > 0 ? wayTo(field, x, y, middle.x, middle.y, 20) : middle
  const ex = to.x - x
  const ey = to.y - y
  const away = Math.sqrt(ex * ex + ey * ey) || 1
  const isFar = to === middle ? away > 60 : away > 4
  if (isFar) {
    push.x += ex / away * 60
    push.y += ey / away * 60
  }
}

/** Moving sheep head for the next open gate on the way home, once they can see it. */
function pushToGate(field: Field, x: number, y: number, vx: number, vy: number) {
  let gateX = (field.gate[0] + field.gate[1]) / 2
  let gateY = field.wallY - 16
  for (let c = field.crossings.length - 1; c >= 0; c--) {
    const crossing = field.crossings[c]
    if (y > crossing.y - crossing.half) {
      const [from, to] = nearestWay(crossing, x)
      // A wide way through is a gap to go round, so they make for the near side of it and not its middle.
      const inside = Math.min((to - from) / 2, 40 * field.scale)
      gateX = Math.min(to - inside, Math.max(from + inside, x))
      gateY = crossing.y - crossing.half - 8
      break
    }
  }
  const qx = gateX - x
  const qy = gateY - y
  const away = Math.sqrt(qx * qx + qy * qy) || 1
  const moving = Math.min(1, Math.sqrt(vx * vx + vy * vy) / 25)
  const sees = FLOCK.gateSee * field.reach
  if (away < sees) {
    const pull = FLOCK.gatePull * moving * (1 - away / sees * 0.6)
    push.x += qx / away * pull
    push.y += qy / away * pull
  }
}

/** The wall the gate is in. Closed to sheep everywhere but the gate, from both sides. */
function keepBehindWall(flock: Flock, field: Field, i: number, oldY: number) {
  const { x, y, vy, home } = flock
  const { wallY } = field
  const isAtGate = isInGate(field, x[i])
  if ((oldY - wallY) * (y[i] - wallY) <= 0 && !isAtGate) {
    y[i] = oldY > wallY ? wallY + 1 : wallY - 1
    vy[i] = -vy[i] * 0.2
  }
  else if (Math.abs(y[i] - wallY) < GROUND.wall && !isAtGate) {
    const side = y[i] > wallY ? 1 : -1
    y[i] = wallY + side * GROUND.wall
    if (vy[i] * side < 0)
      vy[i] = 0
  }
  // It has been counted, so it never comes back out, however crowded it gets in there.
  if (home[i] && y[i] > wallY - GROUND.wall) {
    y[i] = wallY - GROUND.wall
    vy[i] = Math.min(0, vy[i])
  }
}

function keepOffEdges(flock: Flock, field: Field, i: number) {
  const { x, y, vx, vy } = flock
  const { sheepEdge } = GROUND
  if (x[i] < sheepEdge) {
    x[i] = sheepEdge
    vx[i] = Math.abs(vx[i]) * 0.3
  }
  if (x[i] > field.width - sheepEdge) {
    x[i] = field.width - sheepEdge
    vx[i] = -Math.abs(vx[i]) * 0.3
  }
  if (y[i] < sheepEdge) {
    y[i] = sheepEdge
    vy[i] = Math.abs(vy[i])
  }
  if (y[i] > field.height - sheepEdge) {
    y[i] = field.height - sheepEdge
    vy[i] = -Math.abs(vy[i]) * 0.3
  }
}

/** Walls, streams, bushes and the car: a sheep goes round them, never into them. */
function keepOutOfThings(flock: Flock, field: Field, i: number, oldX: number, oldY: number) {
  if (field.bushes.length === 0 && field.crossings.length === 0 && !flock.car)
    return
  body.x = flock.x[i]
  body.y = flock.y[i]
  pushOutOfBushes(body, field, 0)
  if (flock.car)
    keepClearOfCar(body, flock.car, field, 5)
  for (const crossing of field.crossings) {
    if (holdBack(crossing, body, oldX, oldY))
      flock.vy[i] *= 0.2
  }
  flock.x[i] = body.x
  flock.y[i] = body.y
}

/** Moves the whole field on by `dt` seconds: the dog towards `want`, then every sheep. Changes `flock`. */
export function stepFlock(flock: Flock, field: Field, want: { x: number, y: number }, dt: number) {
  const { count, x, y, vx, vy, home, kind, fright, dog } = flock
  const { reach } = field
  stepDog(dog, field, want, dt)
  stepCar(flock, field, dt)
  if (flock.car)
    keepClearOfCar(dog, flock.car, field, 9)

  const squares = sortIntoSquares(flock, field)
  const middle = { x: 0, y: 0 }
  const out = count - countHome(flock)
  for (let i = 0; i < count; i++) {
    if (!home[i]) {
      middle.x += x[i]
      middle.y += y[i]
    }
  }
  middle.x /= out || 1
  middle.y /= out || 1

  for (let i = 0; i < count; i++) {
    const me = KINDS[kind[i]]
    const isHome = home[i] === 1
    lookAround(flock, field, squares, i)
    const { weight } = around
    push.x = around.fx
    push.y = around.fy

    const gx = x[i] - dog.x
    const gy = y[i] - dog.y
    const toDog = Math.sqrt(gx * gx + gy * gy) || 1
    const fear = FLOCK.fear * reach * me.fear
    const isScared = !isHome && toDog < fear && canSee(field, x[i], y[i], dog.x, dog.y)

    // Fright passes from sheep to sheep, fading a little each time.
    fright[i] = Math.max(isScared ? 1 : 0, (weight ? around.fright / weight : 0) * FLOCK.passOn, fright[i] - dt * 1.5)
    const alarm = isHome ? 0 : fright[i]

    if (isScared) {
      const shove = (1 - toDog / fear) * (toDog < FLOCK.panic ? 620 : 420) + 60
      push.x += gx / toDog * shove
      push.y += gy / toDog * shove
    }
    if (weight) {
      const together = 1.6 + 3.9 * alarm
      const follow = 0.8 + 2.4 * alarm
      push.x += (around.x / weight - x[i]) * together
      push.y += (around.y / weight - y[i]) * together
      push.x += (around.vx / weight - vx[i]) * follow
      push.y += (around.vy / weight - vy[i]) * follow
    }
    if (!isHome) {
      pushFromHedges(field, x[i], y[i])
      if (weight < 2 && !isScared)
        pushToTheRest(field, x[i], y[i], middle)
    }
    for (const bush of field.bushes) {
      const ex = x[i] - bush.x
      const ey = y[i] - bush.y
      const away = Math.sqrt(ex * ex + ey * ey) || 1
      if (away < bush.r + GROUND.sheepBush) {
        push.x += ex / away * 700
        push.y += ey / away * 700
      }
    }
    // Only while it is moving. Stopped for them it is just something to walk round, or nobody would ever cross.
    if (flock.car && !flock.car.isWaiting && !isHome) {
      const ex = x[i] - flock.car.x
      const ey = y[i] - flock.car.y
      const away = Math.sqrt(ex * ex + ey * ey) || 1
      if (away < CAR.fear * reach) {
        const shove = (1 - away / (CAR.fear * reach)) * 420 + 60
        push.x += ex / away * shove * 0.4
        push.y += (ey < 0 ? -1 : 1) * shove
      }
    }
    if (isHome) {
      push.x += (field.pen.x - x[i]) * 1.2
      push.y += (field.pen.y - y[i]) * 1.2
    }
    else if (y[i] > field.wallY - 8) {
      pushToGate(field, x[i], y[i], vx[i], vy[i])
    }

    const drag = 3.2 - 1.7 * alarm
    vx[i] += (push.x - vx[i] * drag) * dt
    vy[i] += (push.y - vy[i] * drag) * dt
    const speed = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i])
    const top = (isScared && toDog < FLOCK.panic ? FLOCK.top * 1.35 : isHome ? 40 * reach : 30 + (FLOCK.top - 30) * alarm) * me.top * Math.sqrt(reach)
    if (speed > top) {
      vx[i] *= top / speed
      vy[i] *= top / speed
    }
    const oldX = x[i]
    const oldY = y[i]
    x[i] += vx[i] * dt
    y[i] += vy[i] * dt
    keepOutOfThings(flock, field, i, oldX, oldY)
    keepBehindWall(flock, field, i, oldY)
    keepOffEdges(flock, field, i)
    if (!isHome && y[i] < field.wallY - 8)
      home[i] = 1
  }
  flock.seconds += dt
}

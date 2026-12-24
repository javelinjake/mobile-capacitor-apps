import type { Car, Field, Flock, Road } from './types'
import { CAR } from './numbers'

/** How big the car is in this field. It grows a little with the field, as the dog's reach does, so it still looks like one. */
export function carSize(field: Field): { length: number, width: number } {
  return { length: CAR.length * field.reach, width: CAR.width * field.reach }
}

/** The first car sets off after a few seconds, and they take turns to come from each side. */
function setOff(road: Road, field: Field, seconds: number): Car | null {
  const trip = Math.floor(seconds / road.every)
  const sinceTurn = seconds - trip * road.every
  // Only in the first moment of each turn: a car that has gone does not come straight back.
  if (sinceTurn > 0.1 || trip === 0)
    return null
  const heading = trip % 2 === 1 ? 1 : -1
  const { length } = carSize(field)
  return { x: heading === 1 ? -length : field.width + length, y: road.y, heading, isWaiting: false, untilBeep: 0, beeps: 0 }
}

/** Whether something on the road is close enough in front that the car has to stop. */
function isInFront(car: Car, x: number, y: number, field: Field): boolean {
  const { length, width } = carSize(field)
  const ahead = (x - car.x) * car.heading - length / 2
  return Math.abs(y - car.y) < width / 2 + 10 && ahead > -length / 2 && ahead < CAR.sees * field.reach
}

function hasToWait(car: Car, flock: Flock, field: Field): boolean {
  if (isInFront(car, flock.dog.x, flock.dog.y, field))
    return true
  for (let i = 0; i < flock.count; i++) {
    if (!flock.home[i] && isInFront(car, flock.x[i], flock.y[i], field))
      return true
  }
  return false
}

/** Moves the car on. It stops for a sheep or the dog, beeps, and carries on when the road is clear. */
export function stepCar(flock: Flock, field: Field, dt: number) {
  const { road } = field
  if (!road)
    return
  if (!flock.car) {
    flock.car = setOff(road, field, flock.seconds)
    return
  }
  const car = flock.car
  car.isWaiting = hasToWait(car, flock, field)
  if (car.isWaiting) {
    car.untilBeep -= dt
    if (car.untilBeep <= 0) {
      car.untilBeep = CAR.beepEvery
      car.beeps++
    }
    return
  }
  car.untilBeep = 0
  car.x += car.heading * CAR.speed * field.reach * dt
  const { length } = carSize(field)
  if (car.x < -length || car.x > field.width + length)
    flock.car = null
}

/** Nothing is ever under the car: whatever would be is set down beside it. */
export function keepClearOfCar(body: { x: number, y: number }, car: Car, field: Field, gap: number) {
  const { length, width } = carSize(field)
  const ex = body.x - car.x
  const ey = body.y - car.y
  const overX = length / 2 + gap - Math.abs(ex)
  const overY = width / 2 + gap - Math.abs(ey)
  if (overX <= 0 || overY <= 0)
    return
  if (overX < overY)
    body.x += ex < 0 ? -overX : overX
  else
    body.y += ey < 0 ? -overY : overY
}

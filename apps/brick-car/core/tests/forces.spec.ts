import { describe, expect, it } from 'vitest'
import { dragForce, motorForce, motorForcePerWheel, PHYSICS_V1, rollingResistance, steeringAngle, tyreGrip, wheelForces } from '../src'

describe('motor', () => {
  it('gives the same total force however many wheels are driven (AC14)', () => {
    const total = motorForce(PHYSICS_V1, 0.5, 1)
    for (const wheels of [1, 2, 4, 6, 8])
      expect(motorForcePerWheel(total, wheels) * wheels).toBeCloseTo(total, 9)
  })

  it('falls off with speed past the power limit and stops at top speed', () => {
    expect(motorForce(PHYSICS_V1, 0.1, 1)).toBeCloseTo(PHYSICS_V1.motor.maxForce)
    expect(motorForce(PHYSICS_V1, 5, 1)).toBeLessThan(motorForce(PHYSICS_V1, 1, 1))
    expect(motorForce(PHYSICS_V1, PHYSICS_V1.motor.topSpeed, 1)).toBe(0)
  })
})

describe('tyres and surfaces (AC15)', () => {
  const base = { tyre: 'road' as const, load: 4, longitudinalSpeed: 1, lateralSpeed: 1, driveForce: 0, brake: 0 }

  it('grips less on mud than on tile for the same tyre', () => {
    expect(tyreGrip(PHYSICS_V1, 'road', 'mud')).toBeLessThan(tyreGrip(PHYSICS_V1, 'road', 'tile'))
    const mud = Math.abs(wheelForces(PHYSICS_V1, { ...base, surface: 'mud' }).lateral)
    const tile = Math.abs(wheelForces(PHYSICS_V1, { ...base, surface: 'tile' }).lateral)
    expect(mud).toBeLessThan(tile)
  })

  it('off-road tyres beat road tyres in mud, and lose to them on tile', () => {
    expect(tyreGrip(PHYSICS_V1, 'offroad', 'mud')).toBeGreaterThan(tyreGrip(PHYSICS_V1, 'road', 'mud'))
    expect(rollingResistance(PHYSICS_V1, 'offroad', 'mud')).toBeLessThan(rollingResistance(PHYSICS_V1, 'road', 'mud'))
    expect(tyreGrip(PHYSICS_V1, 'road', 'tile')).toBeGreaterThan(tyreGrip(PHYSICS_V1, 'offroad', 'tile'))
  })

  it('braking spends grip that steering would have used', () => {
    const free = Math.abs(wheelForces(PHYSICS_V1, { ...base, surface: 'tile', lateralSpeed: 0.6 }).lateral)
    const braking = Math.abs(wheelForces(PHYSICS_V1, { ...base, surface: 'tile', lateralSpeed: 0.6, brake: 1 }).lateral)
    expect(braking).toBeLessThan(free)
  })
})

describe('air and steering', () => {
  it('drag grows with exposed area and speed squared (AC16 basis)', () => {
    const small = dragForce(PHYSICS_V1, [0, 0, 2], { front: 0.05, side: 0, top: 0 })[2]
    const big = dragForce(PHYSICS_V1, [0, 0, 2], { front: 0.1, side: 0, top: 0 })[2]
    expect(Math.abs(big)).toBeCloseTo(Math.abs(small) * 2, 9)
    expect(Math.abs(dragForce(PHYSICS_V1, [0, 0, 4], { front: 0.05, side: 0, top: 0 })[2])).toBeCloseTo(Math.abs(small) * 4, 9)
  })

  it('steering help softens the angle at speed but never removes it', () => {
    const slow = steeringAngle(PHYSICS_V1, 1, 0.5, true)
    const fast = steeringAngle(PHYSICS_V1, 1, 6, true)
    expect(fast).toBeLessThan(slow)
    expect(fast).toBeGreaterThan(0)
    expect(steeringAngle(PHYSICS_V1, 1, 6, false)).toBe(PHYSICS_V1.steering.maxAngle)
  })
})

import type { Rng } from '@ld/utils/random/rng'
import type { TeaConfig, TeaTrayConfig } from './config'
import type { TeaBell, TeaEvent } from './types'

/**
 * The tea on a tray on a bus. Every phone runs this for its own player, step by fixed step, so the same leaning on
 * the same route spills the same tea everywhere. The road pushes the tea sideways on bends; potholes, braking and
 * Request Stops kick it. Leaning the phone the same way as the push holds it level.
 */

export interface Tray {
  /** How far the tea has sloshed up one side: minus is left. Past the rim it spills. */
  slosh: number
  speed: number
  tea: number
}

/** A kick at a moment of the ride. */
export interface TeaKick {
  atMs: number
  force: number
}

export const fullTray = (config: Pick<TeaConfig, 'fullCup'>): Tray => ({ slosh: 0, speed: 0, tea: config.fullCup })

const between = (rng: Rng, [low, high]: readonly [number, number]) => low + rng.next() * (high - low)

/** The route: bends, potholes and braking spaced through the ride, the last well before the end. */
export function makeRoute(rng: Rng, config: Pick<TeaConfig, 'rideMs' | 'route'>): TeaEvent[] {
  const { route } = config
  const kinds = ['bend', 'pothole', 'brake'] as const
  const events: TeaEvent[] = []
  let at = route.firstAtMs
  while (at < config.rideMs - route.gapMs[1]) {
    const kind = kinds[rng.weighted(kinds.map(name => route.weights[name]))]
    const side = rng.next() < 0.5 ? -1 : 1
    if (kind === 'bend') {
      const ms = Math.round(between(rng, route.bendMs))
      events.push({ kind, atMs: Math.round(at), ms, force: side * between(rng, route.bendForce) })
      at += ms
    }
    else {
      events.push({ kind, atMs: Math.round(at), ms: 0, force: side * between(rng, kind === 'pothole' ? route.potholeKick : route.brakeKick) })
    }
    at += between(rng, route.gapMs)
  }
  return events
}

/** The road's push on the tea at a moment of the ride: any bend under way, eased in and out. */
export function roadPush(route: readonly TeaEvent[], atMs: number, easeMs: number): number {
  let push = 0
  for (const event of route) {
    if (event.kind !== 'bend' || atMs < event.atMs || atMs >= event.atMs + event.ms)
      continue
    const ease = easeMs > 0 ? Math.min(1, (atMs - event.atMs) / easeMs, (event.atMs + event.ms - atMs) / easeMs) : 1
    push += event.force * ease
  }
  return push
}

/** The jolts of a ride: potholes and braking, and each Request Stop (alternate ones kick opposite ways). */
export function kicksOf(route: readonly TeaEvent[], bells: readonly TeaBell[], rideStartAt: number, bellKick: number): TeaKick[] {
  return [
    ...route.filter(event => event.kind !== 'bend').map(event => ({ atMs: event.atMs, force: event.force })),
    ...bells.map((bell, index) => ({ atMs: bell.at - rideStartAt, force: index % 2 === 0 ? bellKick : -bellKick })),
  ].sort((a, b) => a.atMs - b.atMs)
}

/** The kicks landing after `fromMs` and up to `toMs`, added together. */
export function kickBetween(kicks: readonly TeaKick[], fromMs: number, toMs: number): number {
  return kicks.reduce((sum, kick) => kick.atMs > fromMs && kick.atMs <= toMs ? sum + kick.force : sum, 0)
}

/** One step of the tea. `lean` is the phone's tilt, -1 to 1; `push` the road's; `kick` any jolt in this step. */
export function stepTray(tray: Tray, lean: number, push: number, kick: number, dtMs: number, config: TeaTrayConfig): Tray {
  const dt = dtMs / 1000
  let speed = tray.speed + kick + (config.push * (push - lean) - config.spring * tray.slosh - config.damping * tray.speed) * dt
  let slosh = tray.slosh + speed * dt
  if (Math.abs(slosh) > config.maxSlosh) {
    slosh = Math.sign(slosh) * config.maxSlosh
    speed = 0
  }
  const over = Math.max(0, Math.abs(slosh) - config.rim)
  return { slosh, speed, tea: Math.max(0, tray.tea - over * config.spillRate * dt) }
}

/** A whole ride (or the first `untilMs` of it) with the lean a function of time. For tests and pretend players. */
export function rideTray(route: readonly TeaEvent[], kicks: readonly TeaKick[], lean: (atMs: number) => number, untilMs: number, config: TeaConfig): Tray {
  let tray = fullTray(config)
  for (let at = 0; at < untilMs; at += config.stepMs) {
    const next = Math.min(untilMs, at + config.stepMs)
    tray = stepTray(tray, lean(next), roadPush(route, next, config.route.easeMs), kickBetween(kicks, at, next), next - at, config.tray)
  }
  return tray
}

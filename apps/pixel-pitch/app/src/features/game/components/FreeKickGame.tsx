import type { RoundKind } from '@ld/pixel-pitch-core'
import type { GoalScene } from '../lib/goal-scene'
import type { KeeperPose } from '../lib/goalkeeper-sprite'
import { loadImage, useCanvasLoop } from '@ld/game'
import { betweenPosts, kickAt, kickRounds, markerAt, targetAt } from '@ld/pixel-pitch-core'
import { useReducedEffects } from '@ld/react-utils'
import { clamp } from '@ld/utils/number/clamp'
import { useEffect, useMemo, useRef, useState } from 'react'
import { play } from '@/lib/sound/sound'
import { art } from '../lib/art'
import { drawGoalFrame, drawGoalScene, drawNetRipple } from '../lib/goal-scene'
import { drawKeeper, KEEPER_HEIGHT, keeperPalette } from '../lib/goalkeeper-sprite'
import { drawBall } from '../lib/pixel-sprite'
import { useGameConfig } from '../queries/use-game'
import { usePlayConfig } from '../queries/use-play-config'
import { useGameClock } from './game-clock'

/** A tap sooner than this after the round starts is ignored: nobody can mean it, and the server refuses it. */
const MIN_TAP_MS = 150
/** How long each kick's result stays up: a Big Chance's one kick gets a long look, the arcade's five keep moving. */
const FEEDBACK_MS = { chance: 1600, arcade: 1100 }
const FLIGHT_MS = 520

const GOAL_WIDTH = 100
const GOAL_HEIGHT = 36
/** How high the aim sweeps across the goal: over the wall, under the bar. */
const AIM_HEIGHT = 26
const WALL_PLAYERS = 4

type Outcome = 'top' | 'goal' | 'saved' | 'wall' | 'wide'
const VERDICT: Record<Outcome, string> = { top: 'Top corner!', goal: 'Goal!', saved: 'Saved!', wall: 'Into the wall!', wide: 'Wide!' }
/** What is different about a round, said before the kick so the player can get ready. */
const TWIST: Record<RoundKind, string> = { steady: '', fast: 'Fast aim!', narrow: 'Long range: small target', moving: 'Moving target: catch it inside the post' }

/** The wall: outfield players in a dark kit, so they read as the other side and never as the keeper. */
const WALL_PALETTE = keeperPalette({ top: '#e2483d', topShade: '#a8302a', shorts: '#f4f4f4', gloves: '#f2b27e', gloveShade: '#c9814f', skin: '#f2b27e', skinShade: '#c9814f', hair: '#2b1a10' })

const clamp01 = (value: number) => clamp(value, 0, 1)

/**
 * Free Kick, at a goal: a wall in front, a keeper on the line and the aim sweeping across the goal above the wall, and a
 * little past each post. The target is in a top corner, just inside a post. Tap to kick: in the bright target is the
 * top corner (3 points), close to it a goal (2), a little off and the keeper gets there (1), further off it hits the
 * wall (0), and past the post it is wide (0), wherever the target is. Each kick says how far out it is and which corner.
 * Scored by the server from the tap's milliseconds with the game's seed (`kickRounds`, `kickAt`): the aim is the timing
 * marker drawn across the goal, so what the player sees is exactly what is scored.
 *
 * In the arcade it is five kicks; a round can be fast, have a small target or a moving one, and a kick right after a top
 * corner counts double. In the daily challenge (endless) the first kick into the wall ends it. A Big Chance (`chance`)
 * is one kick, and its goal line is the moment's own (`moments.freeKickPoints`).
 */
export function FreeKickGame({ seed, onFinish, chance = false }: { seed: string, onFinish: (taps: number[]) => void, chance?: boolean }) {
  const config = usePlayConfig()
  /** The round clocks run on this: it stands still while the app is in the background, so no round is lost there. */
  const clock = useGameClock()
  const reduced = useReducedEffects()
  const { moments } = useGameConfig()
  const rounds = useMemo(() => kickRounds(seed, config), [seed, config])
  const { perfect, good, ok, wide } = config.minigames.kick
  const scene = useMemo<GoalScene>(() => {
    const standHeight = 16
    const left = 28
    const ground = standHeight + GOAL_HEIGHT + 14
    const width = GOAL_WIDTH + left * 2
    return { width, height: ground + 66, left, ground, goalWidth: GOAL_WIDTH, goalHeight: GOAL_HEIGHT, spot: { x: width / 2 + 8, y: ground + 56 }, standHeight }
  }, [])
  const [round, setRound] = useState(0)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  /** The last kick was a top corner, so this one counts double (the arcade only). */
  const [hot, setHot] = useState(false)
  const [doubled, setDoubled] = useState(false)
  const [total, setTotal] = useState(0)
  const endless = config.minigames.endless
  const goalAt = chance ? moments.freeKickPoints : 2
  const [crowd, setCrowd] = useState<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const startedAt = useRef(clock.now())
  const taps = useRef<number[]>([])
  const roundRef = useRef(0)
  /** The kick taken this round: where it went (0 to 1 along the bar), what it came to, and when (clock and round ms). */
  const taken = useRef<{ aim: number, outcome: Outcome, at: number, ms: number } | null>(null)

  useEffect(() => {
    let live = true
    void loadImage(art('pitch/crowd_strip_tile.png')).then(image => live && setCrowd(image))
    return () => {
      live = false
    }
  }, [])

  const strike = () => {
    if (taken.current)
      return
    const now = clock.now()
    const ms = Math.round(now - startedAt.current)
    if (ms < MIN_TAP_MS)
      return
    const bar = rounds[round]
    const points = kickAt(bar, ms, config)
    const result: Outcome = !betweenPosts(markerAt(bar, ms), config) ? 'wide' : points >= 3 ? 'top' : points >= goalAt ? 'goal' : points > 0 ? 'saved' : 'wall'
    taps.current.push(ms)
    play('kick')
    if (result === 'top' || result === 'goal')
      clock.after(FLIGHT_MS - 80, () => play(result === 'top' ? 'perfect' : 'goal', 0.8))
    else
      clock.after(FLIGHT_MS - 80, () => play('error', 0.6))
    taken.current = { aim: markerAt(bar, ms), outcome: result, at: now, ms }
    setOutcome(result)
    setDoubled(hot)
    setTotal(current => current + (hot ? points * 2 : points))
    setHot(points === 3)
    // On the game's clock, so a kick's result is still up (and the next one not yet begun) after time away.
    clock.after(FEEDBACK_MS[chance ? 'chance' : 'arcade'], () => {
      // Endless (the daily challenge): the first kick that scores nothing ends it.
      if (!(endless && points === 0) && round + 1 < rounds.length) {
        startedAt.current = clock.now()
        taken.current = null
        roundRef.current = round + 1
        setRound(round + 1)
        setOutcome(null)
      }
      else {
        onFinish(taps.current)
      }
    })
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        event.preventDefault()
        strike()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useCanvasLoop(canvasRef, {
    update: () => {},
    render: (context) => {
      const now = clock.now()
      const bar = rounds[roundRef.current]
      const shot = taken.current
      const ms = now - startedAt.current
      const { left, ground, spot, goalWidth } = scene
      // The bar runs `wide` past each post: its ends are outside the goal.
      const across = (share: number) => left + ((share - wide) / (1 - 2 * wide)) * goalWidth
      const aimY = ground - AIM_HEIGHT
      drawGoalScene(context, scene, crowd)

      // The target, high in the corner: off (the keeper gets it), good, and the bright top-corner spot.
      const centre = targetAt(bar, shot ? taken.current!.ms : ms)
      for (const [half, colour] of [[ok, 'rgba(58, 63, 114, 0.55)'], [good, 'rgba(63, 163, 77, 0.55)'], [perfect, 'rgba(255, 210, 63, 0.85)']] as const) {
        const from = Math.max(0, centre - half * bar.zone)
        const to = Math.min(1, centre + half * bar.zone)
        context.fillStyle = colour
        context.fillRect(Math.round(across(from)), aimY - 3, Math.max(1, Math.round(across(to) - across(from))), 7)
      }
      // Past the posts, along the aim's line, over any of the target out there: wide, whatever the target.
      context.fillStyle = 'rgba(160, 36, 30, 0.8)'
      context.fillRect(Math.floor(across(0)), aimY - 3, Math.ceil(left - across(0)), 7)
      context.fillRect(left + goalWidth, aimY - 3, Math.ceil(across(1) - left - goalWidth), 7)

      // The keeper, on the line on the side away from the target; diving when the kick is struck.
      const keeperX = across(centre < 0.5 ? 0.76 : 0.24)
      let pose: KeeperPose = { pose: 'ready' }
      if (shot && (shot.outcome === 'saved' || shot.outcome === 'goal' || shot.outcome === 'top')) {
        const since = now - shot.at
        const to = shot.outcome === 'saved' ? { x: across(shot.aim), y: aimY } : { x: keeperX + (across(shot.aim) - keeperX) * 0.55, y: aimY + 6 }
        pose = { pose: 'dive', to, amount: clamp01((since - 60) / 360) + (since > 700 ? clamp01((since - 700) / 260) : 0) }
      }
      drawKeeper(context, keeperX, ground, pose)
      drawGoalFrame(context, scene)

      // The wall, between the ball and the goal: a row of players, arms in, jumping as the kick comes.
      const wallGround = ground + 24
      const wallCentre = across(0.5)
      const jump = shot ? Math.round(4 * Math.sin(Math.min(Math.PI, ((now - shot.at) / 420) * Math.PI))) : 0
      for (let player = 0; player < WALL_PLAYERS; player++) {
        const x = wallCentre + (player - (WALL_PLAYERS - 1) / 2) * 13
        drawKeeper(context, x, wallGround - jump, { pose: 'idle', frame: Math.floor(ms / 400) + player }, WALL_PALETTE)
      }

      if (!shot) {
        // The ball on its spot, and the aim sweeping across the goal above the wall.
        context.fillStyle = 'rgba(7, 11, 30, 0.45)'
        context.fillRect(spot.x - 4, spot.y, 9, 2)
        drawBall(context, spot.x, spot.y - 5, 5)
        const aim = across(markerAt(bar, ms))
        context.fillStyle = Math.floor(ms / 250) % 2 === 0 ? '#ffd23f' : 'rgba(255, 210, 63, 0.6)'
        context.fillRect(Math.round(aim) - 4, aimY - 5, 9, 1)
        context.fillRect(Math.round(aim) - 4, aimY + 5, 9, 1)
        context.fillRect(Math.round(aim) - 5, aimY - 4, 1, 9)
        context.fillRect(Math.round(aim) + 5, aimY - 4, 1, 9)
        drawBall(context, aim, aimY, 3, ms / 90, 0.85)
        return
      }

      // The kick: up over the wall and curling toward the aim; into the net, into the gloves, or into the wall.
      const since = now - shot.at
      const flight = clamp01(since / FLIGHT_MS)
      const from = { x: spot.x, y: spot.y - 5 }
      const into = shot.outcome === 'wall' ? { x: wallCentre + (shot.aim - 0.5) * 40, y: wallGround - KEEPER_HEIGHT + 6 } : { x: across(shot.aim), y: aimY }
      if (shot.outcome === 'wide' && flight >= 1) {
        // Past the post and away into the crowd, shrinking as it goes.
        const t = (since - FLIGHT_MS) / 600
        const away = shot.aim < 0.5 ? -1 : 1
        drawBall(context, into.x + away * 30 * t, into.y - 30 * t, Math.max(1, 3 - 2 * t), since / 40, clamp01(1 - t))
        return
      }
      if (flight < 1) {
        const eased = 1 - (1 - flight) * (1 - flight)
        const curl = Math.sin(flight * Math.PI) * (into.x < from.x ? 10 : -10)
        const x = from.x + (into.x - from.x) * eased + curl
        const y = from.y + (into.y - from.y) * eased - 22 * 4 * flight * (1 - flight)
        drawBall(context, x, y, 5 - 2 * eased, since / 35)
        return
      }
      const after = since - FLIGHT_MS
      if (shot.outcome === 'top' || shot.outcome === 'goal') {
        drawNetRipple(context, into.x, into.y, after / 450)
        drawBall(context, into.x, Math.min(ground - 3, into.y + Math.min(8, after * 0.02)), 3, 2)
      }
      else {
        // Parried or blocked: it bounces back toward us and fades.
        const t = after / 1000
        const away = shot.outcome === 'saved' ? (into.x < keeperX ? -1 : 1) : (shot.aim < 0.5 ? -1 : 1)
        drawBall(context, into.x + away * 40 * t, into.y + 50 * t + 60 * t * t, 3 + t * 2, since / 50, clamp01(1 - after / 700))
      }
    },
  })

  const bar = rounds[round]
  const twist = [TWIST[bar.kind], hot ? 'Hot! Counts double' : ''].filter(Boolean).join(' · ')
  // Where and how far: said before every kick, so a small target reads as a long one.
  const setup = `${bar.yards ?? 20} yards out · top ${bar.side ?? (bar.centre < 0.5 ? 'left' : 'right')} corner`
  return (
    <div className="flex flex-col items-center gap-3">
      {chance
        ? null
        : (
            <div className="flex w-full max-w-sm items-baseline justify-between">
              <span>{endless ? `Kick ${round + 1} · until you miss` : `Kick ${round + 1} of ${rounds.length}${round === rounds.length - 1 ? ' · last' : ''}`}</span>
              <span className="font-display text-xs text-primary tabular-nums">{`${total} pts`}</span>
            </div>
          )}
      <div className="relative w-full max-w-sm">
        <canvas
          ref={canvasRef}
          width={scene.width}
          height={scene.height}
          className="pixel block w-full touch-none border-2 border-slate"
          role="img"
          aria-label="The free kick: the wall, the keeper, and the aim sweeping across the goal"
          onPointerDown={strike}
        />
        {outcome
          ? (
              <div
                key={round}
                className={`pointer-events-none absolute inset-x-0 text-center font-display text-3xl ${outcome === 'top' || outcome === 'goal' ? 'text-primary' : 'text-error'}`}
                style={{ top: '6%', textShadow: '0 3px 0 var(--color-base-200), 3px 0 0 var(--color-base-200), -3px 0 0 var(--color-base-200), 0 -3px 0 var(--color-base-200)', animation: reduced ? undefined : 'pp-pop 180ms steps(3)' }}
                aria-live="polite"
              >
                {`${VERDICT[outcome]}${doubled && outcome !== 'wall' && outcome !== 'wide' ? ' ×2' : ''}`}
              </div>
            )
          : null}
      </div>
      <div className="flex min-h-11 flex-col items-center text-center" aria-live="polite">
        <span className="font-display text-xs text-primary">{setup}</span>
        <span className="font-display text-xs text-warning">{outcome === null ? twist : ''}</span>
      </div>
      <button type="button" className="btn btn-primary h-16 w-full max-w-sm font-display text-lg" onPointerDown={strike} disabled={outcome !== null}>KICK!</button>
      <span className="text-muted">Tap when the aim is over the yellow, tucked inside the post. Close to it still beats the keeper; further off, the keeper or the wall gets there; past the post is wide.</span>
    </div>
  )
}

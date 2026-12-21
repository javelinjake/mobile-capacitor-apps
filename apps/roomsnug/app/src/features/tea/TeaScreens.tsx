import type { RoomView, TeaView, Tray } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { requestTilt, watchTilt } from '@ld/native/tilt'
import { DEFAULT_CONFIG, fullTray, kicksOf, roadPush, stepTray } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ProgressFooter } from '@/components/boxlid/PlayerBits'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { isHost, nameOf, serverNow, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { useTeaControls } from './tea-controls'
import { signAt, signWords } from './tea-words'
import { TeaScene } from './TeaScene'

const config = DEFAULT_CONFIG
const tea = config.tea

/** How the phone is read. Feel, not rules, so they live here rather than in the game's config. */
const FEEL = {
  /** Leaning this far counts as fully over. */
  tiltDegrees: 25,
  /** How long to wait for a first tilt reading before falling back to thumbs. */
  tiltCheckMs: 1_200,
  /** The tray follows the phone this smoothly. */
  leanEaseMs: 90,
  /** Holding a thumb button leans fully over in this long, and letting go comes back as fast. */
  thumbRampMs: 450,
  /** A sign stays up this long after a jolt lands. */
  signHoldMs: 700,
  /** Never more steps than this in one frame, so a phone catching up does not freeze. */
  maxStepsPerFrame: 240,
}

/** Choose tilt or thumbs and hold the tray. The bus goes when everyone is ready, or when the host says. */
export function TeaBoard({ room, game }: { room: RoomView, game: TeaView }) {
  const remaining = useRemaining(game.deadlineAt)
  const setControls = useTeaControls(state => state.setControls)
  const [checking, setChecking] = useState(false)
  const [chosen, setChosen] = useState<'tilt' | 'thumbs' | null>(null)
  const [note, setNote] = useState<string | null>(null)
  // The tilt check can outlast the board (the host starts the bus): then it must not send or switch anything.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const you = room.you
  const playing = you !== null && game.players.includes(you)
  const onBoard = you !== null && game.ready.includes(you)
  const boarding = useRoomSend<MessageOf<'tea.ready'>>(game.rideStartAt, () => onBoard)
  const ready = boarding.waiting !== null || onBoard

  const go = (controls: 'tilt' | 'thumbs') => {
    setControls(controls)
    setChosen(controls)
    boarding.send({ t: 'tea.ready' })
  }

  // iPhones only allow tilt from a tap, and some phones never send it: check for a first reading before relying on it.
  const tryTilt = async () => {
    setChecking(true)
    const access = await requestTilt()
    const works = access === 'granted' && await new Promise<boolean>((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      const stop = watchTilt(() => {
        clearTimeout(timer)
        stop()
        resolve(true)
      })
      timer = setTimeout(() => {
        stop()
        resolve(false)
      }, FEEL.tiltCheckMs)
    })
    if (!mounted.current)
      return
    setChecking(false)
    if (!works)
      setNote(access === 'denied' ? 'Tilt wasn\'t allowed, so it\'s thumbs.' : 'This phone isn\'t sending its tilt, so it\'s thumbs.')
    go(works ? 'tilt' : 'thumbs')
  }

  return (
    <>
      <BoxPanel shadow className="flex flex-col gap-2 px-4 py-3.5">
        <span className="rs-label">All aboard</span>
        <h1 className="ld-display text-[28px] leading-[1.05]">Hold your phone flat, like a tray</h1>
        <p className="text-sm font-semibold">Lean it to keep the tea level. Road signs warn you a second ahead. Everyone has one Request Stop: it jolts the whole bus, you included.</p>
      </BoxPanel>
      {note ? <p className="text-sm font-bold" role="status">{note}</p> : null}
      {playing && !ready
        ? (
            <div className="flex flex-col gap-2">
              <BoxButton tone="accent" size="lg" busy={checking} busyLabel="Checking the tilt" onClick={() => void tryTilt()}>Tilt to balance</BoxButton>
              <BoxButton size="lg" disabled={checking} onClick={() => go('thumbs')}>Use my thumbs</BoxButton>
            </div>
          )
        : playing
          ? <Tag className="self-start normal-case">{`Ready with ${(chosen ?? 'thumbs') === 'tilt' ? 'tilt' : 'thumbs'}. Hold on.`}</Tag>
          : <Tag className="self-start normal-case">You're watching this one.</Tag>}
      <ScreenActions>
        <TimerStrip totalMs={tea.boardMs} remainingMs={remaining} label="seconds until the bus goes" />
        <ProgressFooter room={room} players={game.players} done={you && ready ? [...new Set([...game.ready, you])] : game.ready} verb="holding their tea" />
        {isHost(room) ? <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>Start the bus now</BoxButton> : null}
      </ScreenActions>
    </>
  )
}

interface Frame {
  atMs: number
  lean: number
  tray: Tray
}

/**
 * The ride. This phone runs its own tray from the shared physics, one fixed step at a time against the room's clock,
 * and sends its tea level every few seconds and once at the end. Key it by `rideStartAt`, so a restarted ride starts
 * with a full cup.
 */
export function TeaRide({ room, game }: { room: RoomView, game: TeaView }) {
  const controls = useTeaControls(state => state.controls)
  const you = room.you
  const playing = you !== null && game.players.includes(you)
  const [frame, setFrame] = useState<Frame>(() => ({ atMs: -tea.countdownMs, lean: 0, tray: fullTray(tea) }))
  const rangIt = game.bells.some(bell => bell.by === you)
  const ringing = useRoomSend<MessageOf<'tea.bell'>>(game.rideStartAt, () => rangIt)
  const input = useRef({ tilt: 0, thumb: 0 as -1 | 0 | 1, target: 0 })
  const sim = useRef({ atMs: 0, lean: 0, tray: fullTray(tea), applied: new Set<string>(), reported: null as number | 'final' | null })
  const kicks = useMemo(() => kicksOf(game.route, game.bells, game.rideStartAt, tea.bellKick), [game.route, game.bells, game.rideStartAt])
  const latest = useRef({ kicks, playing, controls })
  latest.current = { kicks, playing, controls }

  useEffect(() => {
    if (controls !== 'tilt')
      return
    return watchTilt((lean) => {
      input.current.tilt = lean
    }, { maxDegrees: FEEL.tiltDegrees })
  }, [controls])

  // Arrow keys work as thumbs, for a laptop.
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const side = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (side !== 0)
        input.current.thumb = event.type === 'keydown' ? side : 0
    }
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', press)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', press)
    }
  }, [])

  useEffect(() => {
    let raf = 0
    const loop = () => {
      const state = sim.current
      const { kicks: allKicks, playing: riding, controls: mode } = latest.current
      const atMs = Math.min(tea.rideMs, serverNow() - game.rideStartAt)
      for (let steps = 0; state.atMs + tea.stepMs <= atMs && steps < FEEL.maxStepsPerFrame; steps++) {
        const next = state.atMs + tea.stepMs
        const typed = input.current
        typed.target = mode === 'tilt' && typed.thumb === 0
          ? typed.tilt
          : Math.max(-1, Math.min(1, typed.target + (typed.thumb === 0 ? -Math.sign(typed.target) * Math.min(Math.abs(typed.target), tea.stepMs / FEEL.thumbRampMs) : typed.thumb * tea.stepMs / FEEL.thumbRampMs)))
        state.lean += (typed.target - state.lean) * Math.min(1, tea.stepMs / FEEL.leanEaseMs)
        let kick = 0
        for (const item of allKicks) {
          const id = `${item.atMs}:${item.force}`
          if (item.atMs <= next && !state.applied.has(id)) {
            state.applied.add(id)
            kick += item.force
          }
        }
        state.tray = stepTray(state.tray, state.lean, roadPush(game.route, next, tea.route.easeMs), kick, tea.stepMs, tea.tray)
        state.atMs = next
      }
      // Slotted by how far this phone has ridden, not by the clock: back from the background it may still be catching
      // up, and 'final' must wait until the whole ride has been worked out.
      const caughtUp = state.atMs + tea.stepMs > tea.rideMs
      const report = atMs < 0 ? null : caughtUp ? 'final' : Math.floor(state.atMs / tea.reportMs)
      // A report that could not go (the line is down) goes on a later frame, the final one included.
      if (riding && report !== null && report !== state.reported && sendToRoom({ t: 'tea.level', level: Math.round(state.tray.tea * 10) / 10 }))
        state.reported = report
      setFrame({ atMs, lean: state.lean, tray: state.tray })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [game.rideStartAt, game.route])

  const bellsAt = game.bells.map(bell => bell.at - game.rideStartAt)
  const sign = frame.atMs >= 0 ? signAt(game.route, bellsAt, frame.atMs, tea.signLeadMs, FEEL.signHoldMs) : null
  const ringer = sign?.sign === 'bell' ? game.bells.find(bell => bell.at - game.rideStartAt >= frame.atMs - FEEL.signHoldMs) : undefined
  const rung = ringing.waiting !== null || rangIt
  const canRing = playing && !rung && frame.atMs >= 0 && frame.atMs < tea.rideMs - tea.bellCutoffMs
  const over = frame.atMs >= tea.rideMs
  const level = Math.round(frame.tray.tea)
  const others = game.ranking.filter(row => game.levels[row.playerId] !== undefined)

  const thumb = (side: -1 | 1, label: string) => (
    <button
      type="button"
      aria-label={label}
      className="ld-box ld-box-press ld-box-focus flex min-h-20 flex-1 touch-none select-none items-center justify-center bg-base-100 text-lg font-bold active:bg-tile-2"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture?.(event.pointerId)
        input.current.thumb = side
      }}
      onPointerUp={() => {
        input.current.thumb = 0
      }}
      onPointerCancel={() => {
        input.current.thumb = 0
      }}
    >
      <span aria-hidden="true">{side < 0 ? '◀ Lean' : 'Lean ▶'}</span>
    </button>
  )

  return (
    <>
      <div className="ld-box ld-box-shadow bg-base-100">
        <TeaScene
          lean={frame.lean}
          slosh={frame.tray.slosh}
          tea={frame.tray.tea}
          fullCup={tea.fullCup}
          rim={tea.tray.rim}
          sign={sign?.sign ?? null}
          side={sign?.side ?? 1}
          countdown={frame.atMs < 0 ? Math.ceil(-frame.atMs / 1000) : null}
          spilling={Math.abs(frame.tray.slosh) > tea.tray.rim && frame.atMs >= 0 && !over}
        />
      </div>
      <div className="flex items-center gap-3">
        {/* Not a live region: it changes with every drop, and would drown out the road signs beside it. */}
        <span className="ld-display ld-tabular text-[40px] leading-none" role="img" aria-label={`${level} percent of your tea left`}>{`${level}%`}</span>
        <span className="text-sm font-bold" aria-live="polite">
          {over
            ? 'Last stop! Counting everyone\'s tea.'
            : frame.atMs < 0
              ? 'The bus is pulling away…'
              : sign
                ? `${signWords(sign.sign, sign.side)}${ringer ? ` ${nameOf(room, ringer.by, 'You')} rang it.` : ''}`
                : controls === 'tilt' ? 'Tilt to keep it level.' : 'Hold a side to lean.'}
        </span>
      </div>
      {playing && !over && controls === 'thumbs'
        ? (
            <div className="flex gap-2" role="group" aria-label="Lean the tray">
              {thumb(-1, 'Lean left')}
              {thumb(1, 'Lean right')}
            </div>
          )
        : null}
      {playing && !over
        ? (
            <BoxButton
              tone={canRing ? 'ink' : 'plain'}
              disabled={!canRing}
              onClick={() => ringing.send({ t: 'tea.bell' })}
            >
              {rung ? 'Bell rung' : 'Request stop'}
            </BoxButton>
          )
        : null}
      {others.length > 0 ? <ScoresSoFar room={room} ranking={others} label="Tea left" row={others.length <= 3} /> : null}
    </>
  )
}

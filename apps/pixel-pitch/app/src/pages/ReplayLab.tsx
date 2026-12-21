import type { CSSProperties } from 'react'
// Standalone Vite entry. Intentionally absent from the app router and production build.
import type { Presentation } from '../features/game/replays/catalogue'
import type { ReplayScene } from '../features/game/replays/from-report'
import type { Layer, Preview } from '../features/game/replays/inspection'
import { MobileShell, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ball from '../assets/game/pitch/ball_0.png'
import { drawReplay } from '../features/game/replays/broadcast'
import { H, W } from '../features/game/replays/camera'
import { inspect, previews } from '../features/game/replays/inspection'
import { Inspector } from '../features/game/replays/Inspector'
import { beat, LENGTH, mirror, moves } from '../features/game/replays/moves'
import { authoredLook, kitOf } from '../features/game/replays/players'
import { SampleMatch } from '../features/game/replays/SampleMatch'
import { SequenceList } from '../features/game/replays/SequenceList'
import { soundtrack } from '../features/game/replays/sound'
import '../assets/base.css'
import '../features/game/replays/viewer.css'

const speeds = [0.25, 0.5, 1]

export function ReplayLab() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [playing, setPlaying] = useState(!reduced && !document.hidden)
  const [speed, setSpeed] = useState(1)
  const [sound, setSound] = useState(false)
  const [playlist, setPlaylist] = useState(!reduced)
  const [index, setIndex] = useState(0)
  const [line, setLine] = useState(0)
  const time = useRef(0)
  const visibleLine = useRef(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const clock = useRef<HTMLSpanElement>(null)
  const audio = useRef<ReturnType<typeof soundtrack> | null>(null)
  const [enabled, setEnabled] = useState<Layer[]>([])
  const [presentation, setPresentation] = useState<Presentation>({ side: 1, look: authoredLook })
  const [seed, setSeed] = useState('')
  const [preview, setPreview] = useState<Preview>('Fit')
  // A chance from the sample match, drawn from its report; null plays the authored scenes.
  const [scene, setScene] = useState<ReplayScene | null>(null)
  const move = useMemo(() => scene?.move ?? (presentation.side === 1 ? moves[index] : mirror(moves[index])), [scene, index, presentation.side])
  const look = useMemo(() => (scene ? { ...scene.look, shadows: presentation.look.shadows } : presentation.look), [scene, presentation.look])

  const render = useCallback((t: number) => {
    time.current = t
    const ctx = canvas.current?.getContext('2d')
    if (ctx) {
      drawReplay(ctx, move, t, look)
      if (enabled.length)
        inspect(ctx, move, t, enabled)
    }
    if (slider.current)
      slider.current.value = String(t)
    if (clock.current && Math.round(t * 10) !== Number(clock.current.dataset.tenth)) {
      clock.current.dataset.tenth = String(Math.round(t * 10))
      clock.current.textContent = `${formatNumber(t, { decimals: 1 })} / ${LENGTH} s`
    }
    const caption = beat(move, t)
    if (visibleLine.current !== caption) {
      visibleLine.current = caption
      setLine(caption)
    }
  }, [move, enabled, look])

  useEffect(() => {
    const onMotion = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setPlaylist(false)
        setPlaying(false)
      }
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', onMotion)
    const onHide = () => {
      if (document.hidden)
        setPlaying(false)
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [])

  useEffect(() => {
    const sfx = audio.current
    if (playing && sound)
      sfx?.play()
    return () => sfx?.stop()
  }, [playing, sound, index])

  useEffect(() => {
    let frame = 0
    let stamp: number | undefined
    let alive = true
    const tick = (now: number) => {
      const prev = time.current
      let next = Math.min(LENGTH, prev + (now - (stamp ?? now)) * speed / 1000)
      const contact = enabled.includes('Pause at contacts') && [move.pass, move.receive, move.shoot, move.impact].find(at => at > prev && at <= next)
      if (contact)
        next = contact
      stamp = now
      if (sound)
        audio.current?.cues(move, prev, next)
      render(next)
      if (contact) {
        setPlaying(false)
      }
      else if (next < LENGTH) {
        frame = requestAnimationFrame(tick)
      }
      else if (playlist && !scene) {
        time.current = 0
        setIndex(i => (i + 1) % moves.length)
      }
      else {
        setPlaying(false)
      }
    }
    void document.fonts.ready.then(() => {
      if (!alive)
        return
      render(time.current)
      if (playing)
        frame = requestAnimationFrame(tick)
    })
    return () => {
      alive = false
      cancelAnimationFrame(frame)
    }
  }, [move, render, playing, speed, playlist, sound, enabled, scene])

  const seek = (at: number) => {
    setPlaying(false)
    render(Math.max(0, Math.min(at, LENGTH)))
  }

  const replay = (next: number) => {
    setScene(null)
    time.current = 0
    if (index === next)
      render(0)
    setIndex(next)
    setPlaying(true)
  }

  return (
    <MobileShell>
      <div className="pp-viewer">
        <ScreenContent>
          <div className="pp-stage">
            <header>
              <h1>
                <img src={ball} className="pixel" alt="" width="26" height="26" />
                Pixel Pitch
              </h1>
              <span>Match highlights</span>
              <button
                type="button"
                className="btn btn-ghost"
                aria-pressed={sound}
                onClick={() => {
                  audio.current ??= soundtrack()
                  if (!sound && playing)
                    audio.current.play()
                  setSound(!sound)
                }}
              >
                Sound
                {' '}
                {sound ? 'on' : 'off'}
              </button>
            </header>
            <div className="pp-film" style={previews[preview] ? { width: previews[preview], marginInline: 'auto' } : undefined}>
              <canvas ref={canvas} width={W} height={H} className="pixel" role="img" aria-label={`${move.minute} minutes, ${move.label}. ${move.commentary.join(' ')}`} />
              <div className="pp-caption">
                <b>
                  {move.minute}
                  ′
                </b>
                <span aria-live={playing ? 'off' : 'polite'}>{move.commentary[line]}</span>
              </div>
            </div>
            <div className="pp-scenes" role="group" aria-label="Select a highlight">
              {moves.map((option, i) => (
                <button
                  className="btn"
                  type="button"
                  key={option.id}
                  aria-pressed={!scene && i === index}
                  onClick={() => {
                    setPlaylist(false)
                    replay(i)
                  }}
                >
                  <span>
                    {option.minute}
                    ′
                  </span>
                  {option.label}
                </button>
              ))}
            </div>
            <div className="pp-teamline">
              {([[look.match?.names[0] ?? 'Harbour Town', true], [look.match?.names[1] ?? 'Emberland', false]] as const).map(([club, home]) => (
                <span key={club} style={{ '--pp-kit': kitOf(look, home).colours[0], '--pp-kit-shade': kitOf(look, home).colours[1] } as CSSProperties}>{club}</span>
              ))}
            </div>
            <SampleMatch
              seed={seed}
              current={scene}
              onScene={(next) => {
                setPlaylist(false)
                setPlaying(true)
                time.current = 0
                setScene(next)
              }}
            />
            <SequenceList
              current={scene}
              onScene={(next) => {
                setPlaylist(false)
                setPlaying(true)
                time.current = 0
                setScene(next)
              }}
            />
          </div>
        </ScreenContent>
        <ScreenFooter className="pp-transport">
          <div className="pp-deck">
            <Inspector
              move={move}
              index={index}
              onScene={(next) => {
                setPlaylist(false)
                replay(next)
              }}
              now={() => time.current}
              seek={seek}
              enabled={enabled}
              onEnabled={setEnabled}
              presentation={presentation}
              onPresentation={setPresentation}
              seed={seed}
              onSeed={setSeed}
              preview={preview}
              onPreview={setPreview}
            />
            <div className="pp-scrub">
              <input
                aria-label="Replay time in seconds"
                type="range"
                min="0"
                max={LENGTH}
                step="0.01"
                ref={slider}
                defaultValue="0"
                onChange={(event) => {
                  setPlaying(false)
                  render(event.currentTarget.valueAsNumber)
                }}
              />
              <span ref={clock} />
            </div>
            <div className="pp-buttons">
              <button type="button" className="btn btn-primary" onClick={() => time.current >= LENGTH ? replay(index) : setPlaying(!playing)}>
                {playing ? 'Pause' : 'Play'}
              </button>
              <button type="button" className="btn" onClick={() => replay(index)}>Replay</button>
              <button
                type="button"
                className="btn"
                aria-pressed={playlist}
                onClick={() => {
                  setPlaylist(!playlist)
                  if (!playlist)
                    replay(0)
                }}
              >
                Loop all
              </button>
              <div className="pp-speeds" role="group" aria-label="Playback speed">
                {speeds.map(rate => (
                  <button key={rate} type="button" className="btn" aria-pressed={speed === rate} onClick={() => setSpeed(rate)}>
                    {rate}
                    ×
                  </button>
                ))}
              </div>
            </div>
          </div>
        </ScreenFooter>
      </div>
    </MobileShell>
  )
}

import type { MatchReport, ReportMoment } from '@ld/pixel-pitch-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useOsReducedMotion } from '@/hooks/use-os-reduced-motion'
import { soundOn } from '@/lib/sound/sound'
import { telemetry } from '@/lib/telemetry/telemetry'
import { H, W } from './camera'
import { sceneOf } from './from-report'
import { beat, LENGTH } from './moves'
import { paintScene } from './paint'
import { soundtrack } from './sound'

const SPEEDS = [1, 0.5, 0.25] as const

/**
 * Saved highlights, one after another: play and pause, replay, previous and next, half speed, scrubbing and sound.
 * Opened only by a tap. With reduced motion it opens paused on the moment of the shot; going to the background pauses
 * it. Drawing a replay never changes what happened.
 */
export function ReplayPlayer({ report, moments, start = 0, playAll = false, returnAtEnd = false, onClose }: { report: MatchReport, moments: readonly ReportMoment[], start?: number, playAll?: boolean, returnAtEnd?: boolean, onClose: () => void }) {
  const reduced = useOsReducedMotion()
  const clips = useMemo(() => moments.flatMap((moment) => {
    const scene = sceneOf(report, moment)
    return scene ? [{ moment, scene }] : []
  }), [report, moments])
  const [index, setIndex] = useState(() => Math.min(start, Math.max(0, clips.length - 1)))
  const [playing, setPlaying] = useState(!reduced)
  const [speed, setSpeed] = useState<number>(1)
  const [sound, setSound] = useState(soundOn)
  const [line, setLine] = useState(0)
  const [ended, setEnded] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const clock = useRef<HTMLSpanElement>(null)
  const time = useRef(reduced ? null : 0)
  const audio = useRef<ReturnType<typeof soundtrack> | null>(null)
  const clip = clips[index]

  const render = useCallback((t: number) => {
    time.current = t
    if (!clip)
      return
    paintScene(canvas.current, clip.scene, t)
    if (slider.current)
      slider.current.value = String(t)
    if (clock.current)
      clock.current.textContent = `${formatNumber(t, { decimals: 1 })} s`
    setLine(beat(clip.scene.move, t))
  }, [clip])

  // A new clip starts from its kick, or paused on its shot with reduced motion.
  useEffect(() => {
    if (!clip)
      return
    const frame = requestAnimationFrame(() => render(time.current ?? clip.scene.move.impact))
    return () => cancelAnimationFrame(frame)
  }, [clip, render])

  useEffect(() => {
    const onHide = () => {
      if (document.hidden)
        setPlaying(false)
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  useEffect(() => {
    if (playing && sound) {
      audio.current ??= soundtrack()
      audio.current.play()
    }
    const sfx = audio.current
    return () => sfx?.stop()
  }, [playing, sound, index])

  useEffect(() => {
    if (!playing || !clip)
      return
    let frame = 0
    let stamp: number | undefined
    const tick = (now: number) => {
      const prev = time.current ?? 0
      const next = Math.min(LENGTH, prev + (now - (stamp ?? now)) * speed / 1000)
      stamp = now
      if (sound)
        audio.current?.cues(clip.scene.move, prev, next)
      render(next)
      if (next >= LENGTH)
        telemetry.track('highlight_control', { action: 'completed' })
      if (next < LENGTH) {
        frame = requestAnimationFrame(tick)
      }
      else if (playAll && index < clips.length - 1) {
        time.current = 0
        setIndex(index + 1)
      }
      else {
        setPlaying(false)
        setEnded(true)
        if (returnAtEnd)
          onClose()
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, clip, speed, sound, render, playAll, index, clips.length, returnAtEnd, onClose])

  const go = (next: number) => {
    telemetry.track('highlight_control', { action: next === index ? 'repeat' : 'select' })
    time.current = 0
    setEnded(false)
    setIndex(next)
    if (next === index)
      render(0)
    setPlaying(true)
  }

  if (!clip)
    return null
  const { move } = clip.scene

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-[#070b1e] shadow-[0_0_0_3px_#354988]">
        <canvas ref={canvas} width={W} height={H} className="pixel block aspect-video w-full" role="img" aria-label={`${move.minute} minutes. ${move.commentary.join(' ')}`} />
        <p className="flex min-h-12 gap-2 px-3 py-1.5 text-lg leading-snug">
          <b className="text-primary">{`${move.minute}′`}</b>
          <span aria-live={playing ? 'off' : 'polite'}>{move.commentary[line]}</span>
        </p>
      </div>
      {clips.length > 1 ? <span className="text-center text-sm text-muted">{`Highlight ${index + 1} of ${clips.length}`}</span> : null}
      <input
        aria-label="Replay time"
        type="range"
        className="range range-xs range-primary w-full"
        min="0"
        max={LENGTH}
        step="0.01"
        ref={slider}
        defaultValue="0"
        onChange={(event) => {
          setPlaying(false)
          setEnded(false)
          render(event.currentTarget.valueAsNumber)
        }}
      />
      <span ref={clock} className="sr-only" />
      <div className="grid grid-cols-4 gap-2">
        <button type="button" className="btn btn-outline h-12 px-1 text-lg" disabled={index === 0} onClick={() => go(index - 1)}>Previous</button>
        <button type="button" className="btn btn-primary col-span-2 h-12 text-lg" onClick={() => (ended ? go(index) : setPlaying(!playing))}>{playing ? 'Pause' : ended ? 'Replay' : 'Play'}</button>
        <button type="button" className="btn btn-outline h-12 px-1 text-lg" disabled={index >= clips.length - 1} onClick={() => go(index + 1)}>Next</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className="btn btn-outline h-12 text-lg" onClick={() => go(index)}>Replay</button>
        <button type="button" className="btn btn-outline h-12 text-lg" aria-pressed={speed !== 1} aria-label={speed === 1 ? 'Speed: normal' : speed === 0.5 ? 'Speed: half' : 'Speed: quarter'} onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed as 1) + 1) % SPEEDS.length])}>
          {speed === 1 ? '1×' : speed === 0.5 ? '½×' : '¼×'}
        </button>
        <button type="button" className={`btn h-12 px-2 text-lg whitespace-nowrap ${sound ? 'btn-accent' : 'btn-outline'}`} aria-pressed={sound} onClick={() => setSound(!sound)}>Sound</button>
      </div>
      <button type="button" className="btn btn-ghost h-12 text-lg" onClick={onClose}>Close</button>
    </div>
  )
}

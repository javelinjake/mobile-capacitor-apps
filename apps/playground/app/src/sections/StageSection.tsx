import type { SaveProblemWords } from '@ld/mobile-ui'
import { addTone, createSynthPlayer, Floaters, useStageCanvas } from '@ld/game'
import { SaveProblem, SegmentedControl, SwitchRow } from '@ld/mobile-ui'
import { createDevicePrefs, isOneOf, isSwitch, useElementHeight } from '@ld/react-utils'
import { useToast } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { PackageSection, Sample } from '@/components/Showcase'

const prefs = createDevicePrefs({
  key: 'ld-playground-prefs',
  defaults: { sound: true, speed: 'slow' as 'slow' | 'fast' },
  allows: { sound: isSwitch, speed: isOneOf('slow', 'fast') },
})

const player = createSynthPlayer({
  sounds: {
    pop: { seconds: 0.2, draw: samples => addTone(samples, { at: 0, seconds: 0.18, frequency: 260, slideTo: 720, gain: 0.5, decay: 18 }) },
  },
  soundOn: () => prefs.get().sound,
  now: () => performance.now(),
})

/** The smallest thing that can stand in for a 3D scene: one colour that comes and goes, drawn by the graphics card. */
function buildStage(canvas: HTMLCanvasElement, lost: () => void) {
  const gl = canvas.getContext('webgl')
  if (!gl)
    throw new Error('No WebGL')
  let frame = 0
  const draw = (now: number) => {
    const beat = 0.5 + 0.5 * Math.sin(now / (prefs.get().speed === 'fast' ? 200 : 700))
    gl.clearColor(beat * 0.7, 0.2, 0.5, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  const onLost = (event: Event) => {
    event.preventDefault()
    cancelAnimationFrame(frame)
    lost()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  return {
    takeAway: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
    dispose() {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', onLost)
    },
  }
}

function StageDemo() {
  const { stage, canvas } = useStageCanvas({ build: buildStage })
  return (
    <div className="flex items-center gap-3">
      {canvas
        ? <canvas key={canvas.key} ref={canvas.ref} width={120} height={80} aria-hidden className="border-2 border-base-300" />
        : <p className="text-sm">This is where the plain view goes.</p>}
      <button type="button" className="btn btn-sm" disabled={!stage} onClick={() => stage?.takeAway()}>Take the graphics away</button>
      <span className="text-sm">{stage ? 'Drawing' : 'Not drawing'}</span>
    </div>
  )
}

function FloatersDemo() {
  const layer = useRef<HTMLDivElement>(null)
  const floaters = useRef<Floaters<'pop' | 'run'> | null>(null)
  const pops = useRef(0)
  useEffect(() => {
    floaters.current = new Floaters(layer.current!, {
      className: 'absolute left-0 top-0 whitespace-nowrap font-bold data-[kind=run]:text-xl data-[kind=run]:text-primary',
      kinds: { pop: { px: 70, ms: 900 }, run: { px: 90, ms: 1100, peak: 1.6 } },
    })
    return () => floaters.current?.dispose()
  }, [])
  return (
    <button
      type="button"
      className="relative h-40 w-full touch-none overflow-hidden border-2 border-base-300 bg-base-200 text-sm"
      onPointerDown={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        pops.current++
        const fifth = pops.current % 5 === 0
        floaters.current?.show(event.clientX - box.left, event.clientY - box.top, fifth ? `Pop ×${pops.current}!` : 'Pop!', fifth ? 'run' : 'pop')
        player.play('pop')
      }}
    >
      Tap anywhere in here
      <div ref={layer} aria-hidden className="pointer-events-none absolute inset-0" />
    </button>
  )
}

function PrefsDemo() {
  const { sound, speed } = prefs.use()
  return (
    <>
      <SwitchRow label="Sound" checked={sound} onChange={value => prefs.update({ sound: value })} />
      <SegmentedControl
        label="How fast the colour above comes and goes"
        options={[{ value: 'slow', label: 'Slow' }, { value: 'fast', label: 'Fast' }]}
        value={speed}
        onChange={value => prefs.update({ speed: value as 'slow' | 'fast' })}
      />
    </>
  )
}

function HeightDemo() {
  const [ref, height] = useElementHeight<HTMLDivElement>()
  const [lines, setLines] = useState(1)
  return (
    <>
      <div ref={ref} className="border-2 border-base-300 p-2 text-sm">
        {Array.from({ length: lines }, (_, index) => <p key={index}>{`Line ${index + 1}`}</p>)}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" className="btn btn-sm" onClick={() => setLines(count => count % 4 + 1)}>Change it</button>
        <span className="ld-tabular text-sm">{`${Math.round(height)} px tall`}</span>
      </div>
    </>
  )
}

const WORDS: SaveProblemWords = {
  future: 'A newer version of the game made this save. Update from the store and it will be here, just as you left it.',
  corrupt: 'Both copies of it are damaged, so there is nothing to carry on from.',
  startAgain: 'Start again',
}

function SaveProblemDemo() {
  const toast = useToast()
  const [kind, setKind] = useState<'future' | 'corrupt'>('corrupt')
  return (
    <>
      <SegmentedControl
        label="What is wrong with it"
        options={[{ value: 'corrupt', label: 'Damaged' }, { value: 'future', label: 'Too new' }]}
        value={kind}
        onChange={value => setKind(value as 'future' | 'corrupt')}
      />
      <div className="flex h-72 border-2 border-base-300">
        <SaveProblem kind={kind} words={WORDS} onStartAgain={() => toast.push('Started again')} />
      </div>
    </>
  )
}

/** The parts a game drawn in 3D on one phone needs, whatever the game is. */
export function StageSection() {
  return (
    <PackageSection id="stage" title="3D games on the device">
      <Sample name="useStageCanvas" note="@ld/game. Keeps a WebGL scene alive as long as its canvas. A phone can take the graphics away at any time: it is built again a moment later, and after a few goes the screen draws something plain.">
        <StageDemo />
      </Sample>
      <Sample name="Floaters and createSynthPlayer" note="@ld/game. Words that pop up and rise, from a fixed pool outside React. The sound is made from arithmetic on the first touch.">
        <FloatersDemo />
      </Sample>
      <Sample name="createDevicePrefs" note="@ld/react-utils. Settings for this phone rather than this player, read before the first frame. A saved value that is no longer allowed goes back to its default.">
        <PrefsDemo />
      </Sample>
      <Sample name="useElementHeight" note="@ld/react-utils. A panel's live height, for framing a scene in the space it leaves.">
        <HeightDemo />
      </Sample>
      <Sample name="SaveProblem" note="@ld/mobile-ui. For a game that keeps its save with createSnapshotStore, when the save cannot be used.">
        <SaveProblemDemo />
      </Sample>
    </PackageSection>
  )
}

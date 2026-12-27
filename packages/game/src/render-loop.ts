/**
 * Drives drawing for a canvas of any kind (three.js, 2D, WebGL) at a chosen quality tier, and steps the tier down when
 * the phone cannot keep up. It knows nothing about the renderer: `render` is called with the time, and draws.
 *
 * Tiers: `still` draws only when asked (`invalidate`), for reduced motion or a saver; `eco` caps at 30 frames a second;
 * `standard` at 60; `smooth` draws every display frame. Stop it while the app is in the background.
 */
export type QualityTier = 'still' | 'eco' | 'standard' | 'smooth'
export const QUALITY_TIERS: readonly QualityTier[] = ['still', 'eco', 'standard', 'smooth']

/** Frames a second each tier aims for. `smooth` is measured against 60 when deciding whether to step down. */
export const TIER_FPS: Record<QualityTier, number> = { still: 0, eco: 30, standard: 60, smooth: 60 }
const TIER_CAP: Record<QualityTier, number> = { still: 0, eco: 30, standard: 60, smooth: Number.POSITIVE_INFINITY }

export interface FrameScheduler {
  request: (callback: (now: number) => void) => number
  cancel: (handle: number) => void
}

export interface RenderFrame {
  /** The scheduler's time for this frame, in milliseconds. */
  now: number
  /** Milliseconds since the last frame drawn, 0 for the first. */
  delta: number
}

export interface RenderLoopOptions {
  render: (frame: RenderFrame) => void
  tier: QualityTier
  /**
   * Called when the loop steps itself down a tier, with the rate it measured. It already draws less often by then: do
   * not also resize a WebGL canvas here, which makes the phone remake its buffer while the scene moves.
   */
  onStepDown?: (tier: QualityTier, measuredFps: number) => void
  /** Frame pacing: over each `windowMs`, below `ratio` of the tier's rate steps down, never below `floor`. */
  pacing?: { windowMs?: number, ratio?: number, floor?: QualityTier }
  /** `requestAnimationFrame` by default. */
  scheduler?: FrameScheduler
}

export interface RenderLoop {
  start: () => void
  stop: () => void
  setTier: (tier: QualityTier) => void
  tier: () => QualityTier
  /** Draw on the next frame even when `still`, or when nothing else would. */
  invalidate: () => void
  /** Frames drawn a second over the last full pacing window, or 0 before there is one. */
  fps: () => number
  running: () => boolean
}

const browserScheduler: FrameScheduler = {
  request: callback => globalThis.requestAnimationFrame(callback),
  cancel: handle => globalThis.cancelAnimationFrame(handle),
}

/** A gap longer than this between display frames (a hidden tab, a stall) restarts the measurement. */
const STALL_MS = 250
/** This many in a row is no stall. It is a phone so far behind that every frame takes that long, and it is measured. */
const CRAWLS_AFTER = 3

export function createRenderLoop(options: RenderLoopOptions): RenderLoop {
  const { render, onStepDown, scheduler = browserScheduler } = options
  const windowMs = options.pacing?.windowMs ?? 3000
  const ratio = options.pacing?.ratio ?? 0.8
  const floor = QUALITY_TIERS.indexOf(options.pacing?.floor ?? 'eco')
  let tier = options.tier
  let handle: number | null = null
  let active = false
  let dirty = true
  let lastFrame = 0
  let lastDrawn = 0
  let windowStart = 0
  let windowFrames = 0
  let measured = 0
  let stalls = 0

  function resetWindow(now = 0) {
    windowStart = now
    windowFrames = 0
  }

  function measure(now: number) {
    if (windowStart === 0) {
      resetWindow(now)
      return
    }
    windowFrames++
    const span = now - windowStart
    if (span < windowMs)
      return
    measured = windowFrames * 1000 / span
    resetWindow(now)
    const index = QUALITY_TIERS.indexOf(tier)
    if (tier !== 'still' && index > floor && measured < TIER_FPS[tier] * ratio) {
      tier = QUALITY_TIERS[index - 1]!
      onStepDown?.(tier, measured)
    }
  }

  function frame(now: number) {
    handle = null
    if (!active)
      return
    stalls = lastFrame && now - lastFrame > STALL_MS ? stalls + 1 : 0
    if (stalls > 0 && stalls <= CRAWLS_AFTER)
      resetWindow()
    lastFrame = now
    const cap = TIER_CAP[tier]
    const due = dirty || (cap > 0 && (cap === Number.POSITIVE_INFINITY || now - lastDrawn >= 1000 / cap - 1))
    if (due) {
      const delta = lastDrawn ? now - lastDrawn : 0
      lastDrawn = now
      dirty = false
      render({ now, delta })
      if (tier !== 'still')
        measure(now)
    }
    // Drawing may have asked for the next frame itself (`invalidate`) or stopped the loop. Asking again would start a
    // second loop beside this one, and each would start another: twice the work every frame until the phone gives out.
    if (tier !== 'still' || dirty)
      wake()
  }

  function wake() {
    if (active && handle === null)
      handle = scheduler.request(frame)
  }

  return {
    start() {
      if (active)
        return
      active = true
      dirty = true
      lastFrame = 0
      lastDrawn = 0
      stalls = 0
      resetWindow()
      wake()
    },
    stop() {
      active = false
      if (handle !== null)
        scheduler.cancel(handle)
      handle = null
    },
    setTier(next) {
      tier = next
      dirty = true
      measured = 0
      stalls = 0
      resetWindow()
      wake()
    },
    tier: () => tier,
    invalidate() {
      dirty = true
      wake()
    },
    fps: () => measured,
    running: () => active,
  }
}

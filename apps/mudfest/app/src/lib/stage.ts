import type { QualityTier, RenderFrame, RenderLoop } from '@ld/game'
import type { FieldEvent, Weekend } from '@ld/mudfest-core'
import type { Picture } from '@/lib/world'
import { createRenderLoop } from '@ld/game'

/** The half of the game a stage needs: what to show, what is happening, and somebody to tell the time to. */
export interface Playing {
  getView: () => { shown: Weekend }
  watch: (watcher: (event: FieldEvent) => void) => () => void
  /** Moves the game on by a frame, calling back after each step of the rules. Returns how far on the next step is, 0 to 1. */
  frame: (deltaMs: number, stepped: () => void) => number
}

export interface StageOptions {
  tier: QualityTier
  onStepDown?: (tier: QualityTier) => void
  /** The phone took the graphics away, or drawing failed. This stage is finished: dispose of it and build another. */
  onLost?: () => void
  /** Everything is built, and the first frame is about to be drawn. */
  onReady?: () => void
}

/**
 * Keeps a picture of the field moving: one loop that moves the game on and then draws it. The drawing buffer changes size only
 * when the screen does, so a phone never has to remake it while mud is flying.
 */
export class FieldStage {
  private readonly loop: RenderLoop
  private readonly observer: ResizeObserver
  private readonly unwatch: () => void
  private shown: Weekend | null = null
  private size = { width: 0, height: 0 }
  private ready = false
  private wanted = false
  private finished = false

  constructor(private readonly canvas: HTMLCanvasElement, readonly picture: Picture, private readonly game: Playing, private readonly options: StageOptions) {
    this.loop = createRenderLoop({ render: frame => this.render(frame), tier: options.tier, onStepDown: options.onStepDown })
    canvas.addEventListener('webglcontextlost', this.onContextLost)
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas.parentElement ?? canvas)
    this.resize()
    this.unwatch = game.watch(event => picture.happened(event))
    this.show()
    void picture.prepare().catch(() => {}).then(() => {
      this.ready = true
      options.onReady?.()
      if (this.wanted)
        this.start()
    })
  }

  start() {
    this.wanted = true
    if (this.ready && !this.finished)
      this.loop.start()
  }

  stop() {
    this.wanted = false
    this.loop.stop()
  }

  setTier(tier: QualityTier) {
    this.loop.setTier(tier)
  }

  fps() {
    return Math.round(this.loop.fps())
  }

  private show() {
    const { shown } = this.game.getView()
    if (shown === this.shown)
      return
    this.shown = shown
    this.picture.setWeekend(shown)
  }

  private render({ now, delta }: RenderFrame) {
    try {
      const between = this.game.frame(delta, () => this.picture.stepped())
      this.show()
      this.picture.render({ now: now / 1000, dt: Math.min(0.1, delta / 1000), between })
    }
    catch (error) {
      this.lose()
      throw error
    }
    if (!this.canvas.dataset.drawn)
      this.canvas.dataset.drawn = 'true'
  }

  private resize() {
    const parent = this.canvas.parentElement ?? this.canvas
    const width = Math.max(1, parent.clientWidth)
    const height = Math.max(1, parent.clientHeight)
    if (width === this.size.width && height === this.size.height)
      return
    this.size = { width, height }
    this.picture.setSize(width, height)
  }

  private onContextLost = (event: Event) => {
    event.preventDefault()
    this.lose()
  }

  private lose() {
    if (this.finished)
      return
    this.finished = true
    this.loop.stop()
    this.options.onLost?.()
  }

  dispose() {
    this.finished = true
    this.loop.stop()
    this.unwatch()
    this.observer.disconnect()
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
    this.picture.dispose()
  }
}

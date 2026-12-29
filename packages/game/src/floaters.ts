/** How one kind of floater moves: how far it rises, for how long, and how big it gets on the way. */
export interface FloaterMotion {
  px: number
  ms: number
  /** Biggest size on the way up, 1.35 by default. */
  peak?: number
}

export interface FloatersOptions<Kind extends string> {
  /** The class each one gets. It must place the element at the top left of the layer; `data-kind` says which kind. */
  className: string
  kinds: Readonly<Record<Kind, FloaterMotion>>
  /** How many can be on show at once. The oldest gives way to the next. */
  pool?: number
}

/**
 * Words and numbers that pop up over a game and rise: coins from a tap, points, "Pop!". Drawn with a fixed pool of elements
 * moved by the browser, outside React, so ten a second cost no renders and never pile up.
 */
export class Floaters<Kind extends string> {
  private readonly pool: HTMLSpanElement[]
  private next = 0

  constructor(layer: HTMLElement, private readonly options: FloatersOptions<Kind>) {
    this.pool = Array.from({ length: options.pool ?? 18 }, () => {
      const span = document.createElement('span')
      span.className = options.className
      span.style.opacity = '0'
      layer.append(span)
      return span
    })
  }

  /** Shows `text` at a point in the layer. `still` fades it where it is, for reduced motion. */
  show(x: number, y: number, text: string, kind: Kind, still = false) {
    const span = this.pool[this.next]!
    this.next = (this.next + 1) % this.pool.length
    span.textContent = text
    span.dataset.kind = kind
    const { px, ms, peak = 1.35 } = this.options.kinds[kind]
    const at = (lift: number, scale: number) => `translate3d(${x}px, ${y - lift}px, 0) translate(-50%, -50%) scale(${scale})`
    span.getAnimations?.().forEach(animation => animation.cancel())
    span.animate?.(
      still
        ? [{ opacity: 1, transform: at(24, 1) }, { opacity: 1, transform: at(24, 1), offset: 0.6 }, { opacity: 0, transform: at(24, 1) }]
        : [
            { opacity: 1, transform: at(8, 0.6) },
            { opacity: 1, transform: at(px * 0.35, peak), offset: 0.2 },
            { opacity: 1, transform: at(px * 0.75, 1), offset: 0.7 },
            { opacity: 0, transform: at(px, 0.95) },
          ],
      { duration: ms, easing: 'ease-out', fill: 'forwards' },
    )
  }

  dispose() {
    for (const span of this.pool)
      span.remove()
  }
}

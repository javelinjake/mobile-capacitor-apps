/**
 * Numbers that pop up and rise: what a tap, a bucket or a find brings in. Drawn with a fixed pool of elements moved by
 * the browser, outside React, so ten taps a second cost no renders and never pile up.
 */
export type FloaterKind = 'tap' | 'lump' | 'bucket' | 'bonus'

const POOL = 18
const RISE: Record<FloaterKind, { px: number, ms: number }> = {
  tap: { px: 70, ms: 650 },
  lump: { px: 110, ms: 1100 },
  bucket: { px: 46, ms: 900 },
  bonus: { px: 120, ms: 1500 },
}

export class Floaters {
  private readonly pool: HTMLSpanElement[]
  private next = 0

  constructor(layer: HTMLElement) {
    this.pool = Array.from({ length: POOL }, () => {
      const span = document.createElement('span')
      span.className = 'dt-floater'
      span.style.opacity = '0'
      layer.append(span)
      return span
    })
  }

  /** Shows `text` at a point in the layer. The oldest one gives way when all are in use. */
  show(x: number, y: number, text: string, kind: FloaterKind, still = false) {
    const span = this.pool[this.next]!
    this.next = (this.next + 1) % POOL
    span.textContent = text
    span.dataset.kind = kind
    const { px, ms } = RISE[kind]
    const at = (lift: number, scale: number) => `translate3d(${x}px, ${y - lift}px, 0) translate(-50%, -50%) scale(${scale})`
    span.getAnimations?.().forEach(animation => animation.cancel())
    span.animate?.(
      still
        ? [{ opacity: 1, transform: at(24, 1) }, { opacity: 1, transform: at(24, 1), offset: 0.6 }, { opacity: 0, transform: at(24, 1) }]
        : [
            { opacity: 1, transform: at(8, 0.6) },
            { opacity: 1, transform: at(px * 0.35, kind === 'tap' ? 1.1 : 1.35), offset: 0.2 },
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

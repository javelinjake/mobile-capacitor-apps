import { vi } from 'vitest'

/**
 * A canvas that remembers which of its pixels have been painted, and nothing about what colour. It is enough to ask what
 * can be seen lying on what. It knows filled boxes, other canvases, clearing, and painting only over what is there already.
 */
export function paintedCanvas() {
  const sheets = new WeakMap<HTMLCanvasElement, Uint8Array>()
  const sheetOf = (canvas: HTMLCanvasElement) => {
    const sheet = sheets.get(canvas) ?? new Uint8Array(canvas.width * canvas.height)
    sheets.set(canvas, sheet)
    return sheet
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    const sheet = sheetOf(this)
    const { width, height } = this
    const kept: Record<string | symbol, unknown> = { canvas: this, globalCompositeOperation: 'source-over' }
    const over = (x: number, y: number, wide: number, high: number, paint: (at: number, across: number, down: number) => void) => {
      for (let down = Math.max(0, -Math.round(y)); down < Math.round(high) && Math.round(y) + down < height; down++) {
        for (let across = Math.max(0, -Math.round(x)); across < Math.round(wide) && Math.round(x) + across < width; across++)
          paint((Math.round(y) + down) * width + Math.round(x) + across, across, down)
      }
    }
    const isFresh = () => kept.globalCompositeOperation === 'source-over'
    const knows: Record<string, unknown> = {
      fillRect: (x: number, y: number, wide: number, high: number) => isFresh() && over(x, y, wide, high, at => sheet[at] = 1),
      clearRect: (x: number, y: number, wide: number, high: number) => over(x, y, wide, high, at => sheet[at] = 0),
      drawImage: (source: HTMLCanvasElement, x: number, y: number) => {
        const from = sheetOf(source)
        if (isFresh())
          over(x, y, source.width, source.height, (at, across, down) => sheet[at] ||= from[down * source.width + across]!)
      },
      getImageData: () => ({ width, height, data: Uint8ClampedArray.from({ length: sheet.length * 4 }, (_, index) => index % 4 === 3 ? sheet[index >> 2]! * 255 : 0) }),
    }
    return new Proxy(kept, {
      get: (_, name) => name in kept ? kept[name] : knows[String(name)] ?? (() => {}),
      set: (_, name, value) => {
        kept[name] = value
        return true
      },
    }) as never
  })
}

import { vi } from 'vitest'

/** Tests have no canvas to paint on. This one takes every stroke and shows nothing, so painting can be run for its sizes and its mistakes. */
export function standInCanvas() {
  const pixels = (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
  const answers: Record<string, unknown> = {
    getImageData: (_x: number, _y: number, width: number, height: number) => pixels(width, height),
    createImageData: pixels,
    measureText: (words: string) => ({ width: words.length * 6 }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    const kept: Record<string | symbol, unknown> = { canvas: this }
    return new Proxy(kept, {
      get: (_, name) => name in kept ? kept[name] : answers[String(name)] ?? (() => {}),
      set: (_, name, value) => {
        kept[name] = value
        return true
      },
    }) as never
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,')
}

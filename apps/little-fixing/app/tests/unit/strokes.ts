import type { Dress } from '@/world/art/kit/months'
import { vi } from 'vitest'
import { wearing } from '@/world/art/kit/months'

/** Every stroke that goes into painting something, colour and all, and where each picture in it is put. */
export function strokesOf(dress: Dress, painting: () => unknown): string {
  const strokes: string[] = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
    const kept: Record<string | symbol, unknown> = { fillRect: (...where: number[]) => void strokes.push(`${String(kept.fillStyle)} ${where.join()}`) }
    const other = (name: string | symbol) => (...given: unknown[]) => {
      strokes.push(`${String(name)} ${given.filter(one => typeof one === 'number').join()}`)
      return { data: [] }
    }
    return new Proxy(kept, { get: (_, name) => name in kept ? kept[name] : other(name) }) as never
  })
  wearing(dress, painting)
  return strokes.join('\n')
}

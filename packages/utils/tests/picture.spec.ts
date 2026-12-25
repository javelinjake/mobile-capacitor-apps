import { describe, expect, it } from 'vitest'
import { canvasToPng, wrapWords } from '../src/image/picture'

/** One wide per letter, like a typewriter. */
const measure = (words: string) => words.length

describe('wrapWords', () => {
  it('breaks between words so every line fits', () => {
    expect(wrapWords('Chair fines own car today', 11, measure)).toEqual(['Chair fines', 'own car', 'today'])
  })

  it('leaves a word that is too long on a line of its own, and nothing for no words', () => {
    expect(wrapWords('a supercalifragilistic day', 5, measure)).toEqual(['a', 'supercalifragilistic', 'day'])
    expect(wrapWords('', 5, measure)).toEqual([])
  })
})

describe('canvasToPng', () => {
  it('hands over the picture, or says that there isn’t one', async () => {
    const png = new Blob(['png'])
    const canvasGiving = (blob: Blob | null) => ({ toBlob: (done: (blob: Blob | null) => void) => done(blob) }) as HTMLCanvasElement

    expect(await canvasToPng(canvasGiving(png))).toBe(png)
    await expect(canvasToPng(canvasGiving(null))).rejects.toThrow('could not be drawn')
  })
})

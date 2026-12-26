import type * as Phaser from 'phaser'

export interface PretendImage {
  key: string
  isShown: boolean
  x: number
  y: number
  alpha: number
  tile: string
  isGone: boolean
}

/**
 * As much of a Phaser scene as the stage and the weather use. It keeps a list of the pictures it holds and of everything put
 * on the screen, so a test can count them.
 */
export function pretendScene() {
  const pictures = new Set<string>()
  const images: PretendImage[] = []
  /** Everything slow it has been asked for: a picture painted, or something given another size or another colour. */
  const work: string[] = []

  function image(x: number, y: number, key: string) {
    const kept: PretendImage = { key, isShown: true, x, y, alpha: 1, tile: '', isGone: false }
    images.push(kept)
    const known: Record<string, unknown> = {}
    // Whatever else it is asked to do, it does nothing and hands itself back, as Phaser's own do.
    const it: object = new Proxy(known, {
      get: (_, name) => name === 'texture' ? { key: kept.key } : known[String(name)] ?? (() => it),
    })
    const set = (change: (...given: never[]) => void) => (...given: never[]) => {
      change(...given)
      return it
    }
    Object.assign(known, {
      setTexture: set((next: string) => void (kept.key = next)),
      setVisible: set((isShown: boolean) => void (kept.isShown = isShown)),
      setPosition: set((left: number, top: number) => void Object.assign(kept, { x: left, y: top })),
      setAlpha: set((alpha: number) => void (kept.alpha = alpha)),
      setSize: set((width: number, height: number) => {
        Object.assign(known, { width, height })
        work.push(`size of ${kept.key}`)
      }),
      setFillStyle: set((fillColor: number) => {
        known.fillColor = fillColor
        work.push('colour')
      }),
      setTilePosition: set((left: number, top: number) => void (kept.tile = `${left},${top}`)),
      destroy: () => void (kept.isGone = true),
      width: 10,
      height: 10,
    })
    return it
  }

  const scene = {
    add: { image, tileSprite: (x: number, y: number, _width: number, _height: number, key: string) => image(x, y, key), rectangle: (x: number, y: number) => image(x, y, 'rectangle') },
    textures: {
      addCanvas: (key: string) => {
        pictures.add(key)
        work.push(`painting ${key}`)
      },
      exists: (key: string) => pictures.has(key),
      remove: (key: string) => void pictures.delete(key),
      get: () => ({ canvas: null, refresh: () => {} }),
    },
  }
  return { scene: scene as unknown as Phaser.Scene, pictures, images, work }
}

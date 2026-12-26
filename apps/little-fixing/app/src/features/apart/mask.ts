/** Which of the pixels in a picture have anything in them. Null where there is no canvas to ask. */
export function maskOf(source: HTMLCanvasElement): ((x: number, y: number) => boolean) | null {
  try {
    const pixels = source.getContext('2d')?.getImageData(0, 0, source.width, source.height).data
    return pixels ? (x, y) => x >= 0 && y >= 0 && x < source.width && y < source.height && pixels[(Math.floor(y) * source.width + Math.floor(x)) * 4 + 3]! > 0 : null
  }
  catch {
    return null
  }
}

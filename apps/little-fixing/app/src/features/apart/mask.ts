/** Whether there is anything at a place in a picture. */
export type Mask = (x: number, y: number) => boolean

/** Which of the pixels in a picture have anything in them. Null where there is no canvas to ask. */
export function maskOf(source: HTMLCanvasElement): Mask | null {
  try {
    const pixels = source.getContext('2d')?.getImageData(0, 0, source.width, source.height).data
    return pixels ? (x, y) => x >= 0 && y >= 0 && x < source.width && y < source.height && pixels[(Math.floor(y) * source.width + Math.floor(x)) * 4 + 3]! > 0 : null
  }
  catch {
    return null
  }
}

/** A hole with no more pixels in it than this is one a fingertip covers. The one through the middle of a gear is. The one inside a belt is not. */
const LITTLE = 120

/** The same with its little holes filled in, for a finger: whoever puts one on the middle of a gear means the gear. */
export function filledIn(isIn: Mask, width: number, height: number): Mask {
  const isHole = new Uint8Array(width * height)
  const seen = new Uint8Array(width * height)
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || isIn(start % width, Math.floor(start / width)))
      continue
    // Everywhere clear that this one leads to, and whether that is out over the edge.
    const patch = [start]
    seen[start] = 1
    let isOpen = false
    for (const at of patch) {
      const [x, y] = [at % width, Math.floor(at / width)]
      for (const [across, down] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (across < 0 || down < 0 || across >= width || down >= height) {
          isOpen = true
        }
        else if (!seen[down * width + across] && !isIn(across, down)) {
          seen[down * width + across] = 1
          patch.push(down * width + across)
        }
      }
    }
    if (!isOpen && patch.length <= LITTLE)
      patch.forEach(at => isHole[at] = 1)
  }
  return (x, y) => isIn(x, y) || (x >= 0 && y >= 0 && x < width && y < height && isHole[Math.floor(y) * width + Math.floor(x)] === 1)
}

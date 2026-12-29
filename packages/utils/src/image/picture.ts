/**
 * An SVG drawing as an image a canvas can draw. The drawing must hold everything it uses: a picture made this way can’t
 * see the page’s stylesheets or typefaces, so write any words onto the canvas instead.
 */
export async function svgToImage(svg: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  return image
}

/** A finished canvas as a PNG, to share or save. */
export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The picture could not be drawn.')), 'image/png')
  })
}

/** Breaks words into lines that fit a width. `measure` says how wide some words are. One very long word is left long. */
export function wrapWords(text: string, width: number, measure: (words: string) => number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (line && measure(longer) > width) {
      lines.push(line)
      line = word
    }
    else {
      line = longer
    }
  }
  return line ? [...lines, line] : lines
}

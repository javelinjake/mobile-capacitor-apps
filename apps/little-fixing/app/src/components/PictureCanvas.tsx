import type { ComponentProps } from 'react'
import type { Picture } from '@/lib/use-picture'

/** What goes with `usePicture`: the canvas itself, stretched so that every art pixel stays square. It fades in, unless it is given a class of its own. */
export function PictureCanvas({ picture: { canvas, width, height, pixel }, className = 'ld-fade-in', ...more }: { picture: Picture } & ComponentProps<'canvas'>) {
  return <canvas ref={canvas} width={width} height={height} className={`lf-bench ${className}`} style={{ width: width * pixel, height: height * pixel }} {...more} />
}

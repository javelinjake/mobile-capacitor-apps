import type { Mat } from './use-mat'

/** What goes with `useMat`: the canvas itself, stretched so that every art pixel stays square. */
export function MatCanvas({ mat: { canvas, width, height, pixel } }: { mat: Mat }) {
  return <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
}

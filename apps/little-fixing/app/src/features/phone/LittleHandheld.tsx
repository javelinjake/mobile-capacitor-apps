import type { ShellId } from '@ld/little-fixing-core'

/** Where the printer has left its lines, down the 56 pixels of it. */
const LINES = Array.from({ length: 13 }, (_, index) => 2 + index * 4)

/** The handheld drawn small, in one of the plastics it can be printed in. The colours are the real one’s. */
export function LittleHandheld({ shell }: { shell: ShellId }) {
  return (
    <svg data-shell={shell} className="lf-little-handheld" viewBox="0 0 31 56" aria-hidden="true" shapeRendering="crispEdges">
      <rect width="31" height="56" className="fill-shell-edge" />
      <rect x="1" y="1" width="29" height="54" className="fill-shell" />
      {LINES.map(y => <rect key={y} x="1" y={y} width="29" height="2" className="fill-shell-line" />)}
      <rect x="3" y="5" width="25" height="25" className="fill-plate" />
      <rect x="5" y="8" width="21" height="18" className="lf-little-grass" />
      <rect x="5" y="8" width="21" height="6" className="lf-little-sky" />
      <rect x="14" y="15" width="3" height="3" className="fill-speech" />
      <rect x="14" y="18" width="3" height="4" className="fill-accent" />
      <rect x="6" y="35" width="3" height="9" className="fill-plate" />
      <rect x="3" y="38" width="9" height="3" className="fill-plate" />
      <rect x="17" y="35" width="4" height="4" className="fill-button-b" />
      <rect x="22" y="39" width="6" height="6" className="fill-button-a" />
      <rect x="10" y="50" width="11" height="3" className="fill-plate" />
    </svg>
  )
}

/** Two rows of waves, coming and going. */
export const WAVE = 'q14-13 28 0t28 0'
const WAVES = [0, 1, 2, 3, 4, 5, 6].map(index => `M${-11 + index * 56} ${index % 2 === 0 ? -136 : -112}${WAVE}`).join('')
const FAR_WAVES = [0, 1, 2, 3, 4, 5, 6].map(index => `M${17 + index * 56} ${index % 2 === 0 ? -184 : -160}${WAVE}`).join('')
const STRIPES = [0, 1, 2, 3, 4, 5]

function Parasol({ x, colour }: { x: number, colour: string }) {
  return (
    <g transform={`translate(${x} -64)`}>
      <path d="M-24 0Q0 -37 24 0Z" className={colour} />
      <path d="M0 -20V17" className="stroke-ink" strokeWidth="3" />
    </g>
  )
}

/** The sea, the sand, two parasols and a windbreak. */
export function Coast() {
  return (
    <>
      <path d="M-400 -600H790V-70H-400Z" className="fill-brolly" />
      <g className="washes fill-none stroke-white" strokeWidth="4" strokeLinecap="round">
        <path d={WAVES} />
        <path d={FAR_WAVES} />
      </g>
      <path d="M-400 -79Q195 -92 790 -79V600H-400Z" className="fill-sand" />
      <Parasol x={65} colour="fill-door" />
      <Parasol x={310} colour="fill-white" />
      {STRIPES.map(stripe => <path key={stripe} d={`M${150 + stripe * 15} -77h15v26h-15z`} className={stripe % 2 === 0 ? 'fill-door' : 'fill-white'} />)}
      <path d="M150 -81V-46M195 -81V-46M240 -81V-46" className="stroke-ink" strokeWidth="4" />
    </>
  )
}

const SHOPS = [
  { name: 'BUTCHER', x: 6, awning: 'fill-door' },
  { name: 'WOOL', x: 134, awning: 'fill-brolly' },
  { name: 'TEAS', x: 262, awning: 'fill-bobble' },
]
const WIDTH = 122
const STRIPES = [0, 1, 2, 3, 4, 5]
const STRIPE = WIDTH / STRIPES.length

/** Three shops, who've noticed. */
export function HighStreet() {
  return SHOPS.map(({ name, x, awning }) => (
    <g key={name} transform={`translate(${x} 0)`}>
      <path d={`M0 -104H${WIDTH}V0H0Z`} className="fill-white" />
      <path d={`M0 -104H${WIDTH}V-78H0Z`} className="fill-ink" />
      <text x={WIDTH / 2} y="-85" textAnchor="middle" className="fill-queue text-[1rem] font-extrabold">{name}</text>
      {STRIPES.map(stripe => <path key={stripe} d={`M${stripe * STRIPE} -78h${STRIPE}v15q${-STRIPE / 2} 13 ${-STRIPE} 0z`} className={stripe % 2 === 0 ? 'fill-white' : awning} />)}
      <path d="M11 -48H85V-11H11Z" className="fill-glass" />
      <path d="M91 -50H113V0H91Z" className="fill-ink" />
    </g>
  ))
}

/** A small kettle, boiling. Drawn around its own middle, to be placed inside a bigger picture. */
export function Kettle({ x, y, scale, steam, className = '' }: { x: number, y: number, scale: number, steam: string, className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} className={className}>
      <path d="M-9 8Q-11 -6 -4 -8H4Q11 -6 9 8Z" className="fill-alarm" />
      <path d="M8 -3L15 -7M-9 -3Q-17 -4 -14 4L-9 5" className="fill-none stroke-alarm" strokeWidth="3" strokeLinecap="round" />
      <path d="M-4 -13q-3 -4 0 -7M4 -13q-3 -4 0 -7" className={`steaming fill-none ${steam}`} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  )
}

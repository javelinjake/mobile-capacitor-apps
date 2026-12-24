/** A small round table with the right number of chairs. */
export function VenuePicture({ seats }: { seats: number }) {
  return (
    <svg viewBox="0 0 58 58" width="54" height="54" aria-hidden="true" className="block shrink-0">
      <circle cx="29" cy="29" r="15" className="fill-tablecloth" />
      {Array.from({ length: seats }, (_, chair) => {
        const angle = chair / seats * 2 * Math.PI - Math.PI / 2
        return <circle key={chair} cx={29 + Math.cos(angle) * 23} cy={29 + Math.sin(angle) * 23} r="5.4" className="fill-candle" />
      })}
    </svg>
  )
}

import { LOGO_SHEEP } from './logo-sheep'

/** The name, with a sheep at the end of it. Its size is the size of the text around it. */
export function Logo({ className = '' }: { className?: string }) {
  const { board, wool, face } = LOGO_SHEEP
  return (
    <span role="img" aria-label="That’ll Do" className={`inline-block text-center font-extrabold leading-[0.86] tracking-[-0.03em] ${className}`}>
      <span className="block">That’ll</span>
      <span className="block whitespace-nowrap">
        Do
        <svg viewBox={`0 0 ${board.width} ${board.height}`} className="ml-[0.03em] inline-block h-[0.37em] w-[0.5em] align-[0.02em]" aria-hidden="true">
          {wool.map(({ x, y, r }) => <circle key={x} cx={x} cy={y} r={r} className="fill-current" />)}
          <ellipse cx={face.x} cy={face.y} rx={face.rx} ry={face.ry} className="fill-grass" />
        </svg>
      </span>
    </span>
  )
}

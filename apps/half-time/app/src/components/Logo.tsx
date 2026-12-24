/** Drawn on a board 40 wide and 60 high. */
export const BOLT = 'M26 0L2 34H18L12 60L38 24H22Z'

/** The name, with a bolt where the hyphen goes. Its size is the size of the text around it. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span role="img" aria-label="Half-Time" className={`inline-block whitespace-nowrap font-extrabold leading-none tracking-[-0.045em] ${className}`}>
      half
      <svg viewBox="0 0 40 60" className="mx-[0.02em] inline-block h-[0.54em] w-[0.36em] align-[-0.04em]" aria-hidden="true">
        <path d={BOLT} className="fill-alarm" />
      </svg>
      time
    </span>
  )
}

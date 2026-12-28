/** ONE LAP, with the O drawn as a very small track. */
export function Logo({ className = 'text-[3.375rem]' }: { className?: string }) {
  return (
    <span role="img" aria-label="One Lap" className={`inline-block origin-bottom-left -skew-x-10 whitespace-nowrap font-race font-extrabold leading-[0.74] tracking-[-0.01em] ${className}`}>
      <svg viewBox="0 0 60 96" aria-hidden="true" className="inline-block h-[0.66em] w-[0.41em] align-baseline">
        <rect x="9" y="9" width="42" height="78" rx="21" fill="none" stroke="currentColor" strokeWidth="18" />
        <rect x="9" y="9" width="42" height="78" rx="21" fill="none" className="stroke-tarmac" strokeWidth="2.5" strokeDasharray="7 7" />
      </svg>
      <span aria-hidden="true">
        NE
        <span className="ml-[0.12em] text-you">LAP</span>
      </span>
    </span>
  )
}

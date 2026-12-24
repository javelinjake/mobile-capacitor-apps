interface StampProps {
  children: string
  /** Red, for anything that went through or ended. Ink, for a no in the minutes. */
  ink?: 'red' | 'dark'
  size?: 'big' | 'small'
  className?: string
}

const SIZES = {
  big: 'rounded-[0.7rem] border-[0.35rem] px-[0.95rem] pb-[0.55rem] pt-[0.95rem] text-[1.875rem] -rotate-[7deg]',
  small: 'rounded-md border-[3px] px-2 pb-1 pt-2 text-base',
}

/** What the clerk brings down on it. */
export function Stamp({ children, ink = 'red', size = 'big', className = '' }: StampProps) {
  const colour = ink === 'red' ? 'border-stamp text-stamp' : 'border-ink text-ink'
  const tilt = size === 'small' ? (ink === 'red' ? '-rotate-[5deg]' : 'rotate-[4deg]') : ''
  return <span className={`inline-block shrink-0 whitespace-nowrap bg-paper font-display leading-none ${SIZES[size]} ${colour} ${tilt} ${className}`}>{children}</span>
}

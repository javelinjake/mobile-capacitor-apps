import type { StarLook } from './icons'
import { starCount } from '@/lib/words'
import { StarIcon } from './icons'

/** Three stars, with this many of them won. `on` and `off` say how each kind looks against what is behind them. */
export function Stars({ count, size, on = 'won', off = 'dim', isPopping = false }: { count: number, size: number, on?: StarLook, off?: StarLook, isPopping?: boolean }) {
  return (
    <span role="img" aria-label={`${starCount(count)} of 3`} className="inline-flex shrink-0 gap-[0.12em]" style={{ fontSize: size }}>
      {[0, 1, 2].map(index => (
        <span key={index} className={isPopping && index < count ? 'star-pop' : ''} style={isPopping ? { animationDelay: `${index * 180}ms` } : undefined}>
          <StarIcon look={index < count ? on : off} size={size} />
        </span>
      ))}
    </span>
  )
}

import type { NewsItem, Said } from './use-news'
import type { Stage } from '@/lib/scene'
import { useEffect, useRef } from 'react'
import { Picture } from '@/lib/pictures'

/**
 * What has just happened, in a card at the foot of the hole: over the earth, clear of everybody digging. It goes by itself
 * and never takes a tap.
 */
export function News({ item }: { item: NewsItem | null }) {
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-2 z-10 flex justify-center" role="status" data-testid="news">
      {item
        ? (
            <div key={item.serial} className="dt-news flex max-w-sm items-center gap-3 rounded-2xl bg-base-100/90 px-3 py-2" style={{ '--dt-news-ms': `${item.ms}ms` } as React.CSSProperties}>
              {item.picture ? <Picture name={item.picture} className="size-14" /> : null}
              <div className="min-w-0">
                <p className="text-xl font-extrabold leading-tight">{item.title}</p>
                <p className="text-base leading-tight text-base-content/85">{item.line}</p>
                {item.extra ? <p className="dt-num text-lg font-extrabold leading-tight text-primary">{item.extra}</p> : null}
              </div>
            </div>
          )
        : null}
    </div>
  )
}

/** What somebody has just said, over their head, and it goes where they go. */
export function Speech({ stage, said }: { stage: Stage | null, said: Said | null }) {
  const bubble = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!stage || !said)
      return
    let frame = 0
    const follow = () => {
      const at = stage.where(said.who)
      const element = bubble.current
      if (at && element) {
        const room = element.parentElement!.clientWidth
        const half = element.offsetWidth / 2
        const x = Math.min(room - half - 6, Math.max(half + 6, at.x))
        const seen = at.y > 90 && at.y < element.parentElement!.clientHeight - 4
        element.style.transform = `translate3d(${x - half}px, ${at.y - element.offsetHeight - 8}px, 0)`
        element.style.opacity = seen ? '1' : '0'
      }
      frame = requestAnimationFrame(follow)
    }
    frame = requestAnimationFrame(follow)
    return () => cancelAnimationFrame(frame)
  }, [stage, said])

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {said ? <span key={said.serial} ref={bubble} className="dt-bubble" style={{ opacity: 0 }} data-testid="speech">{said.text}</span> : null}
    </div>
  )
}

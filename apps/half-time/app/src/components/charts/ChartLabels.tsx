import type { ChartLabel } from './place-labels'
import { useSize } from '@/lib/use-size'
import { placeLabels } from './place-labels'

/** The times or names under a chart. */
export function ChartLabels({ labels, seconds, className = '' }: { labels: ChartLabel[], seconds: number, className?: string }) {
  const [frame, { width }] = useSize<HTMLDivElement>()
  return (
    <div ref={frame} className={`relative h-[1.1875rem] text-[0.9375rem] font-medium leading-[1.1875rem] ${className}`}>
      {width > 0
        ? placeLabels(labels, seconds, width).map(({ words, left, right }) => (
            <span key={`${words} ${left}`} className="absolute top-0 whitespace-nowrap text-center" style={{ left, width: right - left }}>{words}</span>
          ))
        : null}
    </div>
  )
}

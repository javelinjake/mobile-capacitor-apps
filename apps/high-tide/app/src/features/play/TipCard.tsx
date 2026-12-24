import { HandIcon } from '@/components/icons'

/** The one thing to know about a beach, over the sand until the first scoop. A finger goes straight through it. */
export function TipCard({ tip, top }: { tip: string, top: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 z-10 mx-auto max-w-[34rem] px-[1.125rem]" style={{ top }}>
      <p className="rounded-[1.125rem] bg-white px-4 py-3.5 text-[1.1875rem] font-bold leading-snug text-ink">{tip}</p>
    </div>
  )
}

/** The hand that shows a drag, on the first beach, where the first wall wants to go. */
export function ShowHow({ x, y }: { x: number, y: number }) {
  return <div className="pointer-events-none absolute z-10" style={{ left: x, top: y }}><div className="show-how w-fit"><HandIcon /></div></div>
}

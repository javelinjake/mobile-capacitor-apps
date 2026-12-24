import type { Boast } from '@/lib/share/boast'
import { Bulbs } from '../Bulbs'
import { HertzChart } from '../charts/HertzChart'
import { Logo } from '../Logo'

/** What the share picture looks like, on the screen. The picture itself is drawn by lib/share/draw-picture.ts. */
export function ShareCard({ boast }: { boast: Boast }) {
  return (
    <section aria-label={`Your card for ${boast.about}`} className="rounded-[1.625rem] bg-night px-[1.125rem] py-5 text-white">
      <div className="flex items-center justify-between gap-3">
        <Logo className="text-[1.95rem]" />
        <span className="text-base font-semibold">{boast.about}</span>
      </div>
      <p className="mt-[1.375rem] text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.02em] short:mt-3.5 short:text-2xl">{boast.title}</p>
      {boast.hertz.length > 0
        ? <HertzChart hertz={boast.hertz} label={`Frequency through the day. Steady for ${boast.steady}% of it.`} className="mt-4 h-[7.5rem] short:mt-3 short:h-20" />
        : null}
      <div className="mt-[1.125rem] flex items-center justify-between short:mt-3">
        <Bulbs won={boast.won} width={34} on="night" />
        <span className="text-[1.0625rem] font-semibold">{`${boast.steady}% steady`}</span>
      </div>
      <p className="mt-5 text-[1.0625rem] leading-snug short:mt-3">{boast.line}</p>
    </section>
  )
}

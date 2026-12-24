import type { Day } from '@ld/half-time-core'
import { DemandChart } from '@/components/charts/DemandChart'

/** The forecast, the power made so far, and one line about the worst thing happening. */
export function DemandCard({ day, second, making, made, tip }: { day: Day, second: number, making: number, made: readonly number[], tip: string }) {
  return (
    <section className="flex min-h-0 flex-col wide:h-[15.375rem] wide:shrink-0 wide:rounded-[1.75rem] wide:bg-night wide:px-[1.375rem] wide:py-5 wide:text-white">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold wide:text-xl">Demand</h2>
        <p className="text-right text-base font-semibold text-filament wide:text-lg">{tip}</p>
      </div>
      <DemandChart
        day={day}
        label="Forecast of demand, with the power you have made so far"
        className="mt-2 h-[5.5rem] short:mt-1 short:h-[3.75rem] wide:h-auto wide:min-h-0 wide:flex-1"
        now={{ second, making, made }}
      />
    </section>
  )
}

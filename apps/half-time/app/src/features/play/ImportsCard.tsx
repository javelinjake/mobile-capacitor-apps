import type { ReactNode } from 'react'
import { NUMBERS } from '@ld/half-time-core'
import { memo } from 'react'
import { LessIcon, MoreIcon } from '@/components/icons'
import { pressAtOnce } from '@/lib/press'
import { oneDecimal } from '@/lib/words'
import { nextImports } from './use-keys'

function StepButton({ label, isAtEnd, onPress, children }: { label: string, isAtEnd: boolean, onPress: () => void, children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-disabled={isAtEnd || undefined} className="btn btn-primary h-12 min-h-0 w-12 shrink-0 rounded-[0.875rem] p-0 aria-disabled:bg-track aria-disabled:text-muted" {...pressAtOnce(onPress)}>
      {children}
    </button>
  )
}

/** Half a GW at a time, six seconds after it was asked for. `words` counts it in. */
export const ImportsCard = memo(({ wanted, words, onWant, className = '' }: { wanted: number, words: string, onWant: (gigawatts: number) => void, className?: string }) => {
  const change = (by: number) => onWant(nextImports(wanted, by))
  return (
    <section aria-label="Imports" className={`flex flex-col justify-center gap-1.5 rounded-[1.125rem] bg-white p-2.5 text-night short:gap-0.5 short:py-1.5 ${className}`}>
      <div className="flex items-center justify-between">
        <StepButton label="Less imported power" isAtEnd={wanted <= 0} onPress={() => change(-NUMBERS.IMPORTS_STEP)}><LessIcon /></StepButton>
        <output className="text-lg font-extrabold" aria-label={`${oneDecimal(wanted)} gigawatts`}>
          {oneDecimal(wanted)}
          <span className="hidden wide:inline">{' GW'}</span>
        </output>
        <StepButton label="More imported power" isAtEnd={wanted >= NUMBERS.IMPORTS_MOST} onPress={() => change(NUMBERS.IMPORTS_STEP)}><MoreIcon /></StepButton>
      </div>
      <p className="whitespace-nowrap text-center text-[0.9375rem] font-semibold">{words}</p>
    </section>
  )
})

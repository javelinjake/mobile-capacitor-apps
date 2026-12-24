import type { Save } from '@ld/little-fixing-core'
import { clockWords } from '@ld/little-fixing-core'

function printerWords(save: Save): { light: string, words: string } {
  if (save.shelf.length > 0)
    return { light: 'bg-light-ready', words: 'Ready' }
  if (save.printers.some(printer => printer.job))
    return { light: 'bg-light-printing', words: 'Printing' }
  return { light: 'bg-light-idle', words: 'Printer idle' }
}

function PrinterLight({ save }: { save: Save }) {
  const { light, words } = printerWords(save)
  return (
    <span className="flex items-center gap-2">
      <span className={`size-3 rounded-full ${light}`} aria-hidden="true" />
      <span data-testid="printer">{words}</span>
    </span>
  )
}

/** The time, the printer and your money, along the top of the little screen. */
export function StatusLine({ save }: { save: Save }) {
  return (
    <div className="flex h-[42px] items-center justify-between gap-2 px-4 text-lg whitespace-nowrap text-neutral-content">
      <span className="min-w-18" data-testid="clock">{clockWords(save.minute)}</span>
      <PrinterLight save={save} />
      <span className="min-w-18 text-right">{`£${save.cash}`}</span>
    </div>
  )
}

/** The same three as tags floating over the village. */
export function StatusTags({ save }: { save: Save }) {
  return (
    <div className="pointer-events-none flex flex-wrap gap-2 text-lg whitespace-nowrap">
      <span className="lf-tag px-3 py-1" data-testid="clock">{clockWords(save.minute)}</span>
      <span className="lf-tag px-3 py-1">{`£${save.cash}`}</span>
      <span className="lf-tag px-3 py-1"><PrinterLight save={save} /></span>
    </div>
  )
}

/** What A will do, or what to do next. */
export function ActionWords({ hint, goal }: { hint: string | null, goal: string }) {
  return (
    <p className="flex items-center justify-center gap-2.5 text-center" data-testid="action">
      {hint ? <span className="lf-badge size-[26px] shrink-0 text-lg" aria-hidden="true">A</span> : null}
      <span>{hint ?? goal}</span>
    </p>
  )
}

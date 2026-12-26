import type { Save } from '@ld/little-fixing-core'
import { clockWords, dayAndMonth, pounds } from '@ld/little-fixing-core'

function printerWords(save: Save, isNarrow: boolean): { light: string, words: string } {
  if (save.shelf.length > 0)
    return { light: 'bg-light-ready', words: 'Ready' }
  if (save.printers.some(printer => printer.job))
    return { light: 'bg-light-printing', words: 'Printing' }
  return { light: 'bg-light-idle', words: isNarrow ? 'Idle' : 'Printer idle' }
}

function PrinterLight({ save, isNarrow = false }: { save: Save, isNarrow?: boolean }) {
  const { light, words } = printerWords(save, isNarrow)
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className={`size-3 shrink-0 rounded-full ${light}`} aria-hidden="true" />
      <span className="truncate" data-testid="printer">{words}</span>
    </span>
  )
}

/**
 * The day over the time, the printer and your money, along the top of the little screen. If it is ever a squeeze it is the
 * printer that gives way, never the clock or the end of your money.
 */
export function StatusLine({ save, isNarrow = false }: { save: Save, isNarrow?: boolean }) {
  return (
    <div className="flex h-[42px] items-center justify-between gap-2 px-4 text-lg whitespace-nowrap text-neutral-content">
      <span className="flex min-w-18 shrink-0 flex-col text-sm leading-[19px]" data-testid="clock">
        <span>{dayAndMonth(save.day)}</span>
        <span>{clockWords(save.minute)}</span>
      </span>
      <PrinterLight save={save} isNarrow={isNarrow} />
      <span className="min-w-18 shrink-0 text-right" data-testid="money">{pounds(save.cash)}</span>
    </div>
  )
}

/** The same as tags floating over the village. */
export function StatusTags({ save }: { save: Save }) {
  return (
    <div className="pointer-events-none flex flex-wrap gap-2 text-lg whitespace-nowrap">
      <TimeTag save={save} />
      <span className="lf-tag px-3 py-1">{pounds(save.cash)}</span>
      <span className="lf-tag px-3 py-1"><PrinterLight save={save} /></span>
    </div>
  )
}

/** "Tue, June, 7:40pm", over a picture. In two lines if there is no room for one, and never under a page beside it. */
export function TimeTag({ save: { day, minute } }: { save: Pick<Save, 'day' | 'minute'> }) {
  return <span className="lf-tag px-3 py-1 whitespace-normal" data-testid="clock">{`${dayAndMonth(day)}, ${clockWords(minute)}`}</span>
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

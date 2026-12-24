import type { Line } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'

/** Someone talking, or the game telling you something. A, or a tap anywhere on it, goes on. */
export function SpeechBox({ line, style, onNext }: { line: Line | null, style: CSSProperties, onNext: () => void }) {
  return (
    // Always in the page, so a screen reader hears each new line. At the bottom of its space, unless it needs all of it.
    <div className="pointer-events-none absolute z-20 flex flex-col" style={style} role="status">
      {line
        ? (
            <div data-testid="speech" data-hold className="lf-speech pointer-events-auto mt-auto min-h-[124px] shrink-0 touch-none text-2xl" onPointerDown={onNext}>
              {line.who ? <p className="text-xl leading-6 text-speaker">{line.who}</p> : null}
              <p>
                {line.words}
                <span className="lf-badge ml-2 size-5 align-middle text-base" aria-hidden="true">A</span>
              </p>
            </div>
          )
        : null}
    </div>
  )
}

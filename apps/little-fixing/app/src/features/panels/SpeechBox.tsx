import type { Line } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'

/** Someone talking, or the game telling you something. A, or a tap anywhere on it, goes on. */
export function SpeechBox({ line, style, onNext }: { line: Line | null, style: CSSProperties, onNext: () => void }) {
  return (
    // Always in the page, so a screen reader hears each new line.
    <div className="absolute z-20" style={style} role="status">
      {line
        ? (
            <div data-testid="speech" className="lf-speech min-h-[124px] touch-none text-2xl" onPointerDown={onNext}>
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

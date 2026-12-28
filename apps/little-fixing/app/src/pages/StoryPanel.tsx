import type { PageProps } from '@/components/page-props'
import { MORE_TO_COME, storySoFar, village } from '@ld/little-fixing-core'
import { useEffect, useRef } from 'react'
import { Panel } from '@/components/Panel'

const HOW = { 'over': 'Done', 'now': 'Now', 'to-come': null } as const

/** Every chapter you have begun, in the order they are told, the next one without its name, and what is not here yet. */
export function StoryPanel({ shown: { save }, style, play }: PageProps<'story'>) {
  const list = useRef<HTMLOListElement>(null)
  const chapters = storySoFar(village, save)
  // It opens at where you are, not at a gate you mended a year ago. The rest is above it.
  useEffect(() => {
    // In braces: some browsers give back a promise from this, and React would take it for something to call on the way out.
    [...list.current?.querySelectorAll('[aria-current]') ?? []].at(-1)?.scrollIntoView?.({ block: 'center' })
  }, [])
  return (
    <Panel title="The story so far" style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Back to the map</button>}>
      <ol ref={list} className="lf-story" aria-label="The story so far">
        {chapters.map(({ id, name, progress, words, jobs }) => (
          <li key={id} data-progress={progress} aria-current={progress === 'now' ? 'step' : undefined}>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xl">{name}</h2>
              {HOW[progress] ? <span className="shrink-0 text-sm text-[color-mix(in_oklab,var(--color-primary)_65%,var(--color-base-content))]">{jobs && progress === 'now' ? `${jobs.done} of ${jobs.of} mended` : HOW[progress]}</span> : null}
            </div>
            <p>{words}</p>
          </li>
        ))}
      </ol>
      <p className="text-lg">{MORE_TO_COME}</p>
    </Panel>
  )
}

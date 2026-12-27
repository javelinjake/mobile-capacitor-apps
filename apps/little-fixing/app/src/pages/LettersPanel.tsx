import type { PageProps } from '@/components/page-props'
import { letterRead, letterWords, unread } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { sound } from '@/lib/sound'
import { portraitUrl } from '@/world/art/people'

/**
 * The mat inside the front door. Whatever has come is open on it, one at a time, and once they are all read it is the pile,
 * the newest on top. It reads a letter of any kind, and knows nothing about where it came from.
 */
export function LettersPanel({ shown: { save }, style, play }: PageProps<'letters'>) {
  const [fresh] = unread(save)
  const [picked, pick] = useState<string | null>(null)
  const open = fresh?.id ?? picked
  const letter = open === null ? undefined : letterWords(open)

  if (open === null || !letter) {
    return (
      <Panel title="Your letters" style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Step back</button>}>
        {save.letters.length === 0 ? <p className="text-lg">There’s nothing on the mat but the mat.</p> : null}
        <ul className="flex flex-col gap-2" aria-label="Your letters">
          {save.letters.toReversed().map(({ id }) => {
            const words = letterWords(id)
            return words ? <li key={id}><button type="button" className="lf-choice lf-old-letter" onClick={() => pick(id)}><Heads who={words.from} about={words.about} /></button></li> : null
          })}
        </ul>
      </Panel>
    )
  }

  const isNew = fresh !== undefined
  function done() {
    sound.play('page')
    if (!isNew)
      return pick(null)
    if (unread(save).length === 1)
      return play.act(before => letterRead(before, open!))
    play.act(before => letterRead(before, open!), true)
  }
  return (
    <Panel
      key={open}
      title={letter.about}
      style={style}
      onClose={done}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={done}>{isNew ? unread(save).length > 1 ? 'Read the other one' : 'Keep it' : 'Back to the pile'}</button>}
    >
      <article className="lf-post-paper">
        {letter.says.map(words => <p key={words}>{words}</p>)}
        <p className="lf-signed">
          <img src={portraitUrl(letter.from)} alt="" width={42} height={54} />
          {letter.from}
        </p>
      </article>
    </Panel>
  )
}

function Heads({ who, about }: { who: Parameters<typeof portraitUrl>[0], about: string }) {
  return (
    <>
      <img src={portraitUrl(who)} alt="" width={28} height={36} />
      <span className="min-w-0 flex-1 text-left">
        {about}
        <span className="block text-sm text-primary">{`From ${who}`}</span>
      </span>
    </>
  )
}

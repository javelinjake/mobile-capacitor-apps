import type { LetterWords } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { letterRead, LETTERS_IN_A_LAP, letterWords, unread } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { FromPicture, Paper } from '@/features/letters/Paper'
import { nameOf } from '@/features/letters/words'
import { sound } from '@/lib/sound'

/**
 * The mat inside the front door. Whatever has come is open on it, one at a time, and once they are all read it is the pile,
 * the newest on top. It reads a letter of any kind, and knows nothing about where it came from. Postcards go up on the wall
 * of your room instead, and a pile that goes on for ever is only as deep as the last time round.
 */
export function LettersPanel({ shown: { save }, style, play }: PageProps<'letters'>) {
  const [fresh] = unread(save)
  const [picked, pick] = useState<string | null>(null)
  const open = fresh?.id ?? picked
  const letter = open === null ? undefined : letterWords(open)

  if (open === null || !letter) {
    const pile = save.letters.toReversed().flatMap(({ id }) => {
      const words = letterWords(id)
      return words && !words.isPostcard ? [{ id, words }] : []
    }).slice(0, LETTERS_IN_A_LAP)
    return (
      <Panel title="Your letters" style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Step back</button>}>
        {pile.length === 0 ? <p className="text-lg">There’s nothing on the mat but the mat.</p> : null}
        <ul className="flex flex-col gap-2" aria-label="Your letters">
          {pile.map(({ id, words }) => <li key={id}><button type="button" className="lf-choice lf-old-letter" onClick={() => pick(id)}><Heads letter={words} /></button></li>)}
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
  const keep = letter.isPostcard ? 'Put it on the wall' : 'Keep it'
  return (
    <Panel
      key={open}
      title={letter.about}
      style={style}
      onClose={done}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={done}>{isNew ? unread(save).length > 1 ? 'Read the other one' : keep : 'Back to the pile'}</button>}
    >
      <Paper letter={letter} />
    </Panel>
  )
}

function Heads({ letter }: { letter: LetterWords }) {
  return (
    <>
      <FromPicture letter={letter} />
      <span className="min-w-0 flex-1 text-left">
        {letter.about}
        <span className="block text-sm text-primary">{`From ${nameOf(letter)}`}</span>
      </span>
    </>
  )
}

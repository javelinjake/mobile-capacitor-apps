import type { Part } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { canDoAgain, countInTheBox, nextFor, pounds, printAgain, village } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Hooks } from '@/features/board/Hooks'
import { rowOf } from '@/features/board/peg-rows'
import { againWords, howFull, newestPeg, pegState, pegStory, pegTitle, soldSoFar } from '@/features/board/peg-words'
import { PicturePage } from '@/features/board/PicturePage'
import { boxesFor, goToThem, printerFor, whyNoMore } from '@/features/board/printing-more'

/** Everything you have made, each on its own hook, and the shapes of what is still to come. */
export function PegboardPanel({ shown: { save, room }, style, play }: PageProps<'pegboard'>) {
  const [part, choose] = useState<Part | null>(() => newestPeg(save))
  const state = part && pegState(save, part.id)
  const isWanted = part !== null && save.asked.includes(part.id)
  // While it prints there is nowhere to walk to, only a time to wait for.
  const next = isWanted ? nextFor(village, save, part.id) : null
  const waitingFor = next && !next.to ? `${next.words}.` : null
  // What a village needed is no use to anybody but that village, and there is only one of anything made for a side quest.
  const canSell = part !== null && state === 'made' && !isWanted && !rowOf(part)
  const why = canSell ? whyNoMore(save, room, part.id) : null
  const wanted = part && !isWanted ? boxesFor(save, part.id) : 0

  function printMore(item: string) {
    const printer = printerFor(save, room, item)
    if (!printer)
      return play.act(before => ({ save: before, says: [{ who: null, words: goToThem(before) }] }))
    // With what you chose, so the printer does not open on something else.
    play.open({ kind: 'printer', printer: printer.id, item })
  }

  const main = next?.to && part
    ? <button type="button" className="btn btn-primary flex-1" onClick={() => play.follow(part.id)}>Show me</button>
    : canSell
      ? <button type="button" className="btn btn-primary flex-1 px-1" disabled={why !== null} onClick={() => printMore(part.id)}>Print more to sell</button>
      : null

  return (
    <PicturePage
      name="pegs"
      title={part ? pegTitle(save, part) : 'Your pegboard'}
      beside={howFull(save, part)}
      picture={<Hooks save={save} chosen={part?.id ?? null} onChoose={choose} />}
      note={why ?? waitingFor ?? (wanted > 0 ? `${wanted === 1 ? 'A box wants one' : `${wanted} boxes want one`}.` : null)}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <button type="button" className={`btn btn-outline px-3 ${main ? '' : 'flex-1'}`} onClick={play.closePage}>Close</button>
          {main}
        </>
      )}
    >
      <p className="text-lg" aria-live="polite">{part ? pegStory(save, part) : 'Sixty hooks. Everything you mend goes up here, and then you can print more of it to sell.'}</p>
      {part && state === 'made' ? <Numbers part={part} made={save.fitted[part.id]!.plastic} sold={soldSoFar(save, part.id)} inTheBox={countInTheBox(save, part.id)} /> : null}
      {part && canDoAgain(village, save, part.id)
        ? <button type="button" className="lf-aside self-start text-left text-lg" onClick={() => play.act(before => printAgain(village, before, part.id))}>{againWords(save, part.id)}</button>
        : null}
    </PicturePage>
  )
}

function Numbers({ part, made, sold, inTheBox }: { part: Part, made: string, sold: number | null, inTheBox: number }) {
  const numbers = part.pieces || rowOf(part)
    ? [['Made in', made], ['Pieces', part.pieces ?? part.count ?? 1]]
    : [['Made in', made], sold === null ? ['In stock', inTheBox] : ['Sold', sold], ['Price', pounds(part.sells)]]
  return (
    <dl className="flex gap-2">
      {numbers.map(([label, value]) => (
        <div key={label} className="flex-1 rounded-box bg-base-200 px-2 py-1 whitespace-nowrap">
          <dt className="text-sm">{label}</dt>
          <dd className="text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

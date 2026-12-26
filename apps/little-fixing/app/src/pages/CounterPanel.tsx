import type { Outcome, RoomId, Save, Seller } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { BIG_USES, gearBought, hasOneSpare, pounds, printsInASpool, rooms, spareTaken, spoolBought, told, village } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { Panel } from '@/components/Panel'
import { Gear, Spare, Spool } from '@/features/making/ForSale'
import { StampCard } from '@/features/making/StampCard'
import { useKeptRoom } from '@/lib/use-kept-room'

const SHOP: Record<Seller, RoomId> = { Pat: 'post-office', Dov: 'chandlery' }

/** Pat’s counter, and Dov’s. It stays open while you buy one thing after another. */
export function CounterPanel({ page: { seller }, shown: { save }, style, play }: PageProps<'counter'>) {
  const prints = printsInASpool(save)
  const [said, setSaid] = useState({ words: `A spool is ${prints} prints, or ${Math.floor(prints / BIG_USES)} big ones.`, times: 0 })
  const words = useRef<HTMLParagraphElement>(null)
  const say = (line: string) => setSaid(({ times }) => ({ words: line, times: times + 1 }))

  useKeptRoom(words, said)

  // The button you pressed has gone when the thing is yours. The words about it are the next place to be.
  useEffect(() => {
    if (document.activeElement === document.body)
      words.current?.focus({ preventScroll: true })
  }, [said])

  /**
   * One line from the game goes at the foot of the page, and the page stays. More than that, or somebody speaking, has
   * the speech box to itself, so the page closes first.
   */
  function buy(rule: (before: Save) => Outcome) {
    const { says } = rule(save)
    if (says.length !== 1 || says[0]!.who) {
      play.act(rule)
      return
    }
    play.act(before => ({ ...rule(before), says: [] }), true)
    say(says[0]!.words)
  }
  const onShort = (name: string) => say(told.cannotAfford(name)[0]!.words)

  const spools = village.plastics.filter(({ soldBy }) => soldBy === seller)
  const gear = village.gear.filter(({ soldBy }) => soldBy === seller)
  return (
    <Panel
      title={rooms[SHOP[seller]].name}
      beside={pounds(save.cash)}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <p ref={words} tabIndex={-1} role="status" className="lf-said"><span key={said.times}>{said.words}</span></p>
          <button type="button" className="btn btn-outline self-end px-3" onClick={play.closePage}>That’s all</button>
        </>
      )}
    >
      <section>
        <h2 className="text-xl text-primary">Plastic</h2>
        <StampCard save={save} />
        <ul>
          {seller === 'Pat' && hasOneSpare(village, save) ? <Spare save={save} onTake={() => buy(before => spareTaken(village, before))} /> : null}
          {spools.map(({ id }) => <Spool key={id} save={save} plastic={id} onBuy={() => buy(before => spoolBought(village, before, id))} onShort={onShort} />)}
        </ul>
      </section>
      <section>
        <h2 className="text-xl text-primary">Everything else</h2>
        <ul>
          {gear.map(({ id }) => <Gear key={id} save={save} id={id} onBuy={() => buy(before => gearBought(village, before, id))} onShort={onShort} />)}
        </ul>
      </section>
    </Panel>
  )
}

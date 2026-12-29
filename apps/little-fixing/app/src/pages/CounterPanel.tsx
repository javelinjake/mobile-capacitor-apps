import type { Outcome, RoomId, Save, Seller } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { BIG_USES, gearBought, hasOneSpare, pounds, printsInASpool, rooms, spareTaken, spoolBought, told, village } from '@ld/little-fixing-core'
import { Panel } from '@/components/Panel'
import { SaidFoot } from '@/components/SaidFoot'
import { Gear, Spare, Spool } from '@/features/making/ForSale'
import { StampCard } from '@/features/making/StampCard'
import { useSaid } from '@/lib/use-said'

const SHOP: Record<Seller, RoomId> = { Pat: 'post-office', Dov: 'chandlery' }

/** Pat’s counter, and Dov’s. It stays open while you buy one thing after another. */
export function CounterPanel({ page: { seller }, shown: { save }, style, play }: PageProps<'counter'>) {
  const prints = printsInASpool(save)
  const said = useSaid(`A spool is ${prints} prints, or ${Math.floor(prints / BIG_USES)} big ones.`)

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
    said.say(says[0]!.words)
  }
  const onShort = (name: string) => said.say(told.cannotAfford(name)[0]!.words)

  const spools = village.plastics.filter(({ soldBy }) => soldBy === seller)
  const gear = village.gear.filter(({ soldBy }) => soldBy === seller)
  return (
    <Panel
      title={rooms[SHOP[seller]].name}
      beside={pounds(save.cash)}
      style={style}
      onClose={play.closePage}
      footer={<SaidFoot said={said} onClose={play.closePage} />}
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

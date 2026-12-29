import type { PageProps } from '@/components/page-props'
import { talkTo, village, wantsYou } from '@ld/little-fixing-core'
import { Panel } from '@/components/Panel'
import { portraitUrl } from '@/world/art/people'

/**
 * At a counter with somebody behind it: a word with them, or what is for sale. A does the one you most likely came for,
 * which is the shop, unless they have something to tell you.
 */
export function ServedPanel({ page: { seller }, shown: { save }, style, play }: PageProps<'served'>) {
  const hasNews = wantsYou(village, save).includes(seller)
  const talk = () => play.act(before => talkTo(village, before, seller))
  const buy = () => play.act(before => ({ save: before, says: [], then: { kind: 'counter', seller } }))
  const button = (isMain: boolean) => `btn ${isMain ? 'btn-primary' : 'btn-accent'} lf-big w-full`
  return (
    <Panel
      title={seller}
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-outline flex-1" onClick={play.closePage}>Never mind</button>}
    >
      <div className="flex items-center gap-3">
        <img src={portraitUrl(seller)} alt="" width={42} height={54} className="shrink-0" style={{ imageRendering: 'pixelated' }} />
        <p className="text-lg">{hasNews ? `${seller} has something to tell you.` : 'What can I do for you?'}</p>
      </div>
      <button type="button" className={button(hasNews)} data-main={hasNews || undefined} onClick={talk}>{`Talk to ${seller}`}</button>
      <button type="button" className={button(!hasNews)} data-main={!hasNews || undefined} onClick={buy}>See what’s for sale</button>
    </Panel>
  )
}

import type { DoodleView, RoomView } from '@ld/roomsnug-core'
import { BoxPanel, Tag } from '@ld/ui'
import { ChainPicture } from '@/components/boxlid/ChainPicture'
import { rankTile } from '@/components/boxlid/rank'
import { chainArtists } from '@/lib/doodle/strokes'

/** Doodle Relay has no scores: three awards, each with the drawing that won it. */
export function DoodleAwards({ room, game }: { room: RoomView, game: DoodleView }) {
  const gain = room.you ? room.lastGain[room.you] : undefined
  return (
    <>
      <BoxPanel shadow className="flex flex-col items-start gap-1.5 px-4 py-3.5">
        <Tag tone="accent" tilt className="px-2 text-[13px]">Awards</Tag>
        <h1 className="ld-display text-[34px] leading-[1.05]">And the winners are</h1>
      </BoxPanel>
      <ol className="flex flex-col gap-2.5" aria-label="Award winners">
        {game.awards.map((award, index) => {
          const chains = game.chains.filter(chain => game.winners[index]?.includes(chain.id))
          return (
            <li key={award} className="ld-box flex items-stretch gap-3">
              <span className={`ld-display flex w-11 shrink-0 items-center justify-center border-r-[3px] border-base-content text-xl ${rankTile(index + 1)}`}>{index + 1}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-2 pr-2.5">
                <span className="rs-label">{award}</span>
                {chains.length === 0 ? <span className="text-sm font-semibold">No votes</span> : null}
                {chains.map(chain => (
                  <div key={chain.id} className="flex items-center gap-2.5">
                    <div className="w-20 shrink-0 border-2 border-base-content"><ChainPicture chain={chain} /></div>
                    <span className="flex min-w-0 flex-col">
                      <span className="break-words text-[15px] font-bold leading-tight">{chain.prompt}</span>
                      <span className="text-xs font-semibold">{`By ${chainArtists(room, chain)}`}</span>
                    </span>
                  </div>
                ))}
              </div>
            </li>
          )
        })}
      </ol>
      {gain !== undefined ? <p className="text-center text-sm font-bold">{`You got +${gain} room points`}</p> : null}
    </>
  )
}

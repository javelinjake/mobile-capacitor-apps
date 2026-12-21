import type { PiecePosition, PlacedPiece } from '@ld/game'
import type { BootBootView, BootView, RoomView } from '@ld/roomsnug-core'
import type { Cell } from '@ld/utils/grid/shapes'
import type { MessageOf } from '@/hooks/use-room'
import { clampPosition, GridPacker } from '@ld/game'
import { cellsAt, DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, TimerStrip } from '@ld/ui'
import { bounds, fits, takenBy } from '@ld/utils/grid/shapes'
import { useEffect, useState } from 'react'
import { CrossIcon, TickIcon } from '@/components/boxlid/Icons'
import { ProgressFooter } from '@/components/boxlid/PlayerBits'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, listNames, nameOf, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { BOARD_COLOURS, bootPiece, STARTER_FILL } from './boot-pieces'
import { ItemPicture } from './ItemPicture'

const config = DEFAULT_CONFIG

function boardOf(boot: BootBootView): PlacedPiece[] {
  return boot.packed.map((item, index) => ({
    id: `${index}:${item.itemId}`,
    position: item.position,
    ...bootPiece(item.itemId, item.cells, item.packedBy ? undefined : STARTER_FILL),
  }))
}

const whoseBoot = (room: RoomView, boot: BootBootView) => boot.ownerId === room.you ? 'your own boot' : `${nameOf(room, boot.ownerId)}'s boot`

const belowLid = (cells: readonly Cell[], position: PiecePosition, lidRow: number) => cellsAt(cells, position).every(([, y]) => y >= lidRow)

/** Where a new item turns up: in the middle, at the top, above the lid. */
function arrival(cells: readonly Cell[], grid: BootView['grid']): PiecePosition {
  return clampPosition(cells, { x: Math.floor((grid.width - bounds(cells).width) / 2), y: 0, rotation: 0 }, grid)
}

/**
 * Pack the item you were handed into the boot in front of you. Drag it, tap it to turn it, then Pack it. When time
 * runs out, wherever it sits is packed if it fits there; otherwise it is left on the drive. Key it by the pass.
 */
export function BootPack({ room, game }: { room: RoomView, game: BootView }) {
  const remaining = useRemaining(game.deadlineAt)
  const boot = game.boots.find(entry => entry.packerId === room.you) ?? null
  const job = game.yourJob
  const [moved, setMoved] = useState<PiecePosition | null>(null)
  const arrived = room.you !== null && game.placed.includes(room.you)
  const packIt = useRoomSend<MessageOf<'boot.place'>>(game.pass, () => arrived)
  const timeUp = remaining <= 0
  const handedIn = packIt.waiting !== null || arrived
  const packing = Boolean(boot && job) && !handedIn && !timeUp
  useCountdownHaptics(remaining, packing)

  const position = job ? moved ?? arrival(job.item.cells, game.grid) : null
  const taken = boot ? takenBy(boot.packed.map(item => cellsAt(item.cells, item.position))) : new Set<string>()
  const fitsHere = Boolean(job && position && fits(cellsAt(job.item.cells, position), game.grid, taken))
  const sticksOut = Boolean(job && position && !belowLid(job.item.cells, position, game.lidRow))

  const place = () => {
    if (job && position)
      packIt.send({ t: 'boot.place', pass: game.pass, bootId: job.bootId, ...position })
  }

  // Time is up: pack it where it sits, if it fits there. The server allows a moment for it to arrive.
  useEffect(() => {
    if (timeUp && !handedIn && fitsHere)
      place()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fires once, when the timer reaches zero
  }, [timeUp])

  const packers = game.boots.flatMap(entry => entry.packerId ? [entry.packerId] : [])
  const timer = <TimerStrip totalMs={timed(config.boot.placeMs, room.extraTime, config)} remainingMs={remaining} />

  if (!boot) {
    return (
      <>
        <BoxPanel className="flex flex-col gap-1 px-4 py-3">
          <span className="rs-label">{`Pass ${game.pass + 1} of ${game.passes}`}</span>
          <p className="text-base font-bold">Everyone is packing someone else's boot.</p>
        </BoxPanel>
        <ScreenActions>
          {timer}
          <ProgressFooter room={room} players={packers} done={game.placed} verb="packed" />
        </ScreenActions>
      </>
    )
  }

  return (
    <>
      <BoxPanel className="flex items-center gap-3 px-3 py-2.5">
        {job ? <ItemPicture id={job.item.id} cells={job.item.cells} className="h-12 w-16 shrink-0 object-contain" /> : null}
        <span className="flex min-w-0 flex-col">
          <span className="rs-label">{`Pass ${game.pass + 1} of ${game.passes}`}</span>
          <span className="text-lg font-bold leading-tight">{job ? `Pack the ${job.item.name.toLowerCase()}` : 'Packed'}</span>
          <span className="text-[13px] font-semibold">{`into ${whoseBoot(room, boot)}`}</span>
        </span>
      </BoxPanel>
      <div className="ld-box ld-box-shadow mx-auto w-full max-w-[300px] bg-base-100 p-1">
        <GridPacker
          grid={game.grid}
          lidRow={game.lidRow}
          placed={boardOf(boot)}
          piece={packing && job ? bootPiece(job.item.id, job.item.cells) : null}
          position={position ?? undefined}
          onMove={setMoved}
          disabled={!packing}
          label={job ? `${whoseBoot(room, boot)}, with the ${job.item.name.toLowerCase()} to pack` : whoseBoot(room, boot)}
          colors={BOARD_COLOURS}
        />
      </div>
      {packing
        ? (
            <p className="text-center text-sm font-bold" role="status">
              {!fitsHere ? 'It\'s on top of something. Move it.' : sticksOut ? 'It fits, but it sticks out above the lid.' : 'Below the lid. Lovely.'}
            </p>
          )
        : null}
      <ScreenActions>
        {timer}
        {packing
          ? (
              <BoxButton
                tone="ink"
                size="lg"
                disabled={!fitsHere}
                onClick={place}
              >
                {fitsHere ? 'Pack it' : 'Won\'t fit there'}
              </BoxButton>
            )
          : <ProgressFooter room={room} players={packers} done={room.you && handedIn ? [...new Set([...game.placed, room.you])] : game.placed} verb="packed. Waiting for the others" />}
      </ScreenActions>
    </>
  )
}

type Outcome = 'below' | 'out' | 'drive'
const OUTCOME_WORDS: Record<Outcome, string> = { below: 'Below the lid', out: 'Sticking out', drive: 'Left on the drive' }

/** One boot at a time tries to shut: the boot, the verdict, and who packed what. The host can move on. */
export function BootReveal({ room, game }: { room: RoomView, game: BootView }) {
  const boot = game.boots[game.revealIndex]
  const verdict = game.verdicts[game.revealIndex]
  if (!boot || !verdict)
    return null
  const rows = [
    ...boot.packed.flatMap(item => item.packedBy && item.pass !== null
      ? [{ key: `p${item.pass}`, pass: item.pass, id: item.itemId, cells: item.cells, name: item.name, by: item.packedBy, outcome: (belowLid(item.cells, item.position, game.lidRow) ? 'below' : 'out') as Outcome }]
      : []),
    ...boot.dropped.map(item => ({ key: `d${item.pass}`, pass: item.pass, id: item.itemId, cells: item.cells, name: item.name, by: item.packedBy, outcome: 'drive' as Outcome })),
  ].sort((a, b) => a.pass - b.pass)
  const out = rows.filter(row => row.outcome === 'out').map(row => row.name.toLowerCase())
  const drive = rows.filter(row => row.outcome === 'drive').map(row => row.name.toLowerCase())
  const why = out.length > 0
    ? `The ${listNames(out)} ${out.length === 1 ? 'is' : 'are'} in the way.`
    : `Not with the ${listNames(drive)} still on the drive.`
  const gained = Object.entries(verdict.gained).filter(([, points]) => points > 0)
  const last = game.revealIndex + 1 >= game.boots.length

  return (
    <>
      <span className="rs-label">{`Boot ${game.revealIndex + 1} of ${game.boots.length}`}</span>
      <h1 className="ld-display text-[30px] leading-[1.05]">{boot.ownerId === room.you ? 'Your boot' : `${nameOf(room, boot.ownerId)}'s boot`}</h1>
      <div className="ld-box ld-box-shadow mx-auto w-full max-w-[260px] bg-base-100 p-1">
        <GridPacker grid={game.grid} lidRow={game.lidRow} placed={boardOf(boot)} label={`${whoseBoot(room, boot)}, packed`} colors={BOARD_COLOURS} disabled />
      </div>
      <BoxPanel shadow role="status" className={`ld-pop flex flex-col items-start gap-1 px-4 py-3 ${verdict.shut ? 'bg-tile-1' : 'bg-base-100'}`}>
        <span className="flex items-center gap-2">
          {verdict.shut ? <TickIcon /> : <CrossIcon />}
          <span className="ld-display text-[32px] leading-none">{verdict.shut ? 'It shuts!' : 'It won\'t shut'}</span>
        </span>
        <span className="text-sm font-semibold">
          {verdict.shut ? 'Everything in, nothing sticking out.' : why}
          {gained.length > 0 ? ` ${gained.map(([id, points]) => `+${points} ${nameOf(room, id, 'you')}`).join(', ')}.` : ''}
        </span>
      </BoxPanel>
      <ul className="flex flex-col gap-1.5" aria-label="Who packed what">
        {rows.map(row => (
          <li key={row.key} className={`flex items-center gap-2 border-[3px] border-base-content px-2 py-1.5 ${row.outcome === 'drive' ? 'border-dashed' : ''}`}>
            <ItemPicture id={row.id} cells={row.cells} className={`h-8 w-10 shrink-0 ${row.outcome === 'drive' ? 'opacity-50' : ''}`} />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-bold leading-tight">{row.name}</span>
              <span className="text-xs font-semibold">{`Packed by ${nameOf(room, row.by, 'you')}`}</span>
            </span>
            <span className="ml-auto shrink-0 text-[13px] font-bold">{OUTCOME_WORDS[row.outcome]}</span>
          </li>
        ))}
      </ul>
      <ScoresSoFar room={room} ranking={game.ranking} row={game.ranking.length <= 3} />
      {isHost(room)
        ? <ScreenActions><BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'See the scores' : 'Next boot'}</BoxButton></ScreenActions>
        : null}
    </>
  )
}

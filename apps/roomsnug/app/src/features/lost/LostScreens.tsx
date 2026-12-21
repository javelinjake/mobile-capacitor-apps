import type { LostCounterItem, LostView, RoomView } from '@ld/roomsnug-core'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, TimerStrip } from '@ld/ui'
import { useState } from 'react'
import { PlayerName } from '@/components/boxlid/PlayerBits'
import { ScoreTable } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, nameOf, playerOf, useRemaining, useServerNow } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { beatLine, lostRows } from './lost-rows'
import { LostItemPicture } from './LostItemPicture'

const config = DEFAULT_CONFIG
/** How long "Served!" or "Not that one" stays up. */
const FLASH_MS = 2_500

const itemWords = (item: LostCounterItem) => `the ${item.name.charAt(0).toLowerCase()}${item.name.slice(1)}`

/** The customer at your counter: the thing in a picture, or in their own words on the second shift. */
function CustomerCard({ room, game, now, blocked }: { room: RoomView, game: LostView, now: number, blocked: boolean }) {
  const customer = game.customer
  const thanks = game.thanks && now - game.thanks.at < FLASH_MS ? game.thanks : null
  return (
    <BoxPanel shadow className="flex flex-col gap-2 px-3 py-3" aria-live="polite">
      {thanks
        ? <span className="rs-label">{`Served! ${nameOf(room, thanks.from, 'You')} found it.`}</span>
        : <span className="rs-label">Your customer</span>}
      {!customer
        ? <p className="text-base font-bold">Next customer, please…</p>
        : customer.item
          ? (
              <div key={customer.id} className="ld-pop flex items-center gap-3">
                <LostItemPicture id={customer.item.id} className="size-20 shrink-0" />
                <span className="flex flex-col">
                  <span className="text-[13px] font-semibold">They've lost</span>
                  <span className="ld-display text-[26px] leading-[1.05]">{customer.item.name}</span>
                </span>
              </div>
            )
          : (
              <p key={customer.id} className="ld-pop border-[3px] border-base-content bg-base-100 px-3 py-2 text-lg font-bold leading-snug">
                {`“${customer.says}”`}
              </p>
            )}
      {customer
        ? (
            <span className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold">Describe it out loud. Someone here has it.</span>
              <button type="button" className="ld-box-focus shrink-0 text-[13px] font-bold underline disabled:no-underline disabled:opacity-50" disabled={blocked} onClick={() => sendToRoom({ t: 'lost.skip', customer: customer.id })}>
                Send them away
              </button>
            </span>
          )
        : null}
    </BoxPanel>
  )
}

/**
 * A shift at the counter. Your customer is at the top. Your counter is below: when someone describes a thing you
 * have, tap it, then tap their name to send it. The wrong thing comes back and you wait a moment.
 */
export function LostShift({ room, game }: { room: RoomView, game: LostView }) {
  const remaining = useRemaining(game.deadlineAt)
  const now = useServerNow()
  const [picked, setPicked] = useState<string | null>(null)
  const playing = game.counter !== null
  const over = remaining <= 0
  useCountdownHaptics(remaining, playing && !over)
  const locked = Math.max(0, Math.ceil((game.lockedUntil - now) / 1000))
  const item = game.counter?.find(entry => entry.id === picked) ?? null
  const miss = game.miss && now - game.miss.at < FLASH_MS ? game.miss : null
  const served = game.shiftTotals[game.shift] ?? 0
  const last = game.shift > 0 ? game.shiftTotals[game.shift - 1] : null

  const send = (to: string) => {
    if (!item)
      return
    sendToRoom({ t: 'lost.send', itemId: item.id, to })
    setPicked(null)
  }

  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <span className="flex flex-col">
          <span className="rs-label">The room has served</span>
          <span className="ld-display ld-tabular text-[40px] leading-none" role="status">{served}</span>
        </span>
        {last !== null ? <span className="pb-1 text-right text-sm font-bold">{`To beat: ${last}`}</span> : null}
      </div>
      <TimerStrip totalMs={timed(config.lost.shiftMs, room.extraTime, config)} remainingMs={remaining} />
      {playing
        ? <CustomerCard room={room} game={game} now={now} blocked={locked > 0 || over} />
        : <p className="text-sm font-semibold">You're watching this one. Listen out for the descriptions.</p>}
      {playing && game.counter
        ? (
            <>
              <span className="rs-label" aria-live="polite">
                {locked > 0
                  ? `${miss ? `Not that one! It came back from ${nameOf(room, miss.to)}. ` : ''}Wait ${locked}…`
                  : item ? `Send ${itemWords(item)} to…` : 'Your counter. Hear something you\'ve got? Tap it'}
              </span>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Your counter">
                {game.counter.map(entry => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={entry.id === picked}
                    disabled={locked > 0 || over}
                    className={`ld-box-press ld-box-focus flex flex-col items-center gap-0.5 border-[3px] border-base-content px-1 pb-1.5 pt-1 text-center disabled:opacity-50 ${entry.id === picked ? 'ld-box-shadow bg-tile-2' : 'bg-base-100'}`}
                    onClick={() => setPicked(entry.id === picked ? null : entry.id)}
                  >
                    <LostItemPicture id={entry.id} className="size-14" />
                    <span className="text-xs font-bold leading-tight">{entry.name}</span>
                  </button>
                ))}
              </div>
              {item && locked === 0 && !over
                ? (
                    <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={`Send ${itemWords(item)} to`}>
                      {game.players.filter(id => id !== room.you).map(id => (
                        <button
                          key={id}
                          type="button"
                          className="ld-box-press ld-box-focus ld-box-shadow flex min-h-12 items-center border-[3px] border-base-content bg-base-100 px-2 py-1.5 text-left"
                          onClick={() => send(id)}
                        >
                          <PlayerName room={room} player={playerOf(room, id)} size={22} />
                        </button>
                      ))}
                    </div>
                  )
                : null}
            </>
          )
        : null}
    </>
  )
}

/** Between shifts: how the room did, and what changes next. The host can open the doors early. */
export function LostBreak({ room, game }: { room: RoomView, game: LostView }) {
  const remaining = useRemaining(game.deadlineAt)
  const served = game.shiftTotals[game.shift] ?? 0
  const next = config.lost.shifts[game.shift + 1]
  return (
    <>
      <span className="rs-label">{`End of shift ${game.shift + 1}`}</span>
      <BoxPanel shadow className="ld-pop flex flex-col gap-1 px-4 py-3" role="status">
        <span className="ld-display text-[40px] leading-none">{`${served} served`}</span>
        <span className="text-sm font-semibold">{game.mixUps[game.shift] === 1 ? '1 mix-up.' : `${game.mixUps[game.shift] ?? 0} mix-ups.`}</span>
      </BoxPanel>
      <BoxPanel className="flex flex-col gap-1 px-4 py-3">
        <span className="text-lg font-bold">{`Next shift: beat ${served}.`}</span>
        <span className="text-sm font-semibold">
          {[next?.lookalikes ? 'More lookalikes on the counters.' : '', next?.byWords ? 'And the customers won\'t show you, they\'ll only describe it.' : ''].filter(Boolean).join(' ')}
        </span>
      </BoxPanel>
      <ScreenActions>
        <TimerStrip totalMs={timed(config.lost.breakMs, room.extraTime, config)} remainingMs={remaining} />
        {isHost(room) ? <BoxButton tone="ink" onClick={() => sendToRoom({ t: 'host.next' })}>Open the doors</BoxButton> : null}
      </ScreenActions>
    </>
  )
}

/** The room's totals shift by shift, then everyone's points. */
export function LostResults({ room, game }: { room: RoomView, game: LostView }) {
  const totals = game.shiftTotals
  const last = totals.at(-1) ?? 0
  return (
    <>
      <BoxPanel className="flex flex-col gap-1 px-4 py-3">
        <span className="rs-label">The room served</span>
        <span className="flex flex-wrap gap-x-4 text-lg font-bold">
          {totals.map((total, index) => `Shift ${index + 1}: ${total}`).map(line => <span key={line}>{line}</span>)}
        </span>
        {totals.length > 1 ? <span className="text-sm font-semibold">{beatLine(last, totals.at(-2) ?? 0)}</span> : null}
      </BoxPanel>
      <ScoreTable room={room} rows={lostRows(game)} />
    </>
  )
}

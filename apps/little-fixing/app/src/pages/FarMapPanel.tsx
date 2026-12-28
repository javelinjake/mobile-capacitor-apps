import type { PlasticId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { canSend, farPlaces, farShort, hasWritten, isOnItsWay, pounds, printerSent, printersOutThere, sendingCosts, sendingWords, village } from '@ld/little-fixing-core'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { FarMap } from '@/features/sending/FarMap'
import { OnePlace } from '@/features/sending/OnePlace'
import { howItIs, nameOnTheMap } from '@/features/sending/words'
import { useCalm } from '@/lib/use-calm'
import { postcardUrl } from '@/world/art/postcards'

const intoSight = (row: HTMLElement | null) => row?.scrollIntoView?.({ block: 'center' })

/**
 * Pat’s map, in the post office. Everywhere that has written to you is under it, and you can pay for a printer to go to any
 * of them. Once it has gone you are back at the map, to see the wool go on.
 */
export function FarMapPanel({ shown: { save }, style, play }: PageProps<'far-map'>) {
  const isCalm = useCalm()
  const [picked, pick] = useState<string | null>(null)
  const [spools, setSpools] = useState<PlasticId[]>([])
  const [justSent, setJustSent] = useState<string | null>(null)
  // Back at the map, you are at the place you were looking at.
  const [cameFrom, setCameFrom] = useState<string | null>(null)

  if (picked !== null) {
    const costs = sendingCosts(village, picked, spools)
    const back = () => {
      setCameFrom(picked)
      pick(null)
    }
    const isShort = save.cash < costs
    function send() {
      play.act(before => printerSent(village, before, picked!, spools), true)
      setJustSent(picked)
      setCameFrom(null)
      pick(null)
    }
    return (
      <Panel
        key={picked}
        title={nameOnTheMap(picked)}
        style={style}
        onClose={back}
        footer={isOnItsWay(save, picked) || isShort
          ? (
              <>
                {isShort && !isOnItsWay(save, picked) ? <p role="status" className="lf-said">{sendingWords.short(pounds(costs))}</p> : null}
                <button type="button" className={`btn ${isShort ? 'btn-outline self-end px-4' : 'btn-primary flex-1'}`} onClick={back}>Back</button>
              </>
            )
          : (
              <>
                <button type="button" className="btn btn-outline px-4" onClick={back}>Back</button>
                <button type="button" className="btn btn-primary min-w-0 flex-1 px-2" disabled={!canSend(village, save, picked, spools)} onClick={send}>{spools.length === 0 ? 'Pick a spool' : `Send it, ${pounds(costs)}`}</button>
              </>
            )}
      >
        <OnePlace save={save} place={picked} spools={spools} onSpools={setSpools} />
      </Panel>
    )
  }

  return (
    <Panel key="map" title={sendingWords.title} beside={`${printersOutThere(save)} of ${farPlaces.length}`} style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Step back</button>}>
      <FarMap save={save} justSent={justSent} isCalm={isCalm} />
      <p role="status" className="text-lg">{justSent ? sendingWords.sent(farShort(justSent)) : sendingWords.intro}</p>
      <ul className="lf-far-places" aria-label="Everywhere that’s written to you">
        {hasWritten(save).map(({ id }) => (
          <li key={id}>
            <button
              type="button"
              className="lf-choice lf-far-place"
              data-autofocus={id === cameFrom || undefined}
              ref={id === cameFrom ? intoSight : undefined}
              onClick={() => {
                setSpools([])
                setJustSent(null)
                pick(id)
              }}
            >
              <img src={postcardUrl(id)} alt="" width={48} height={32} />
              <span className="min-w-0 flex-1 text-left">
                {nameOnTheMap(id)}
                <span className="block text-sm">{howItIs(save, id)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

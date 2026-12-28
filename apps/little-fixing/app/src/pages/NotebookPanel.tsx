import type { MapSet } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Tab } from '@/features/notebook/Tabs'
import { dayAndMonth, hasBeenToTheBeach, plateBack } from '@ld/little-fixing-core'
import { useLayoutEffect, useRef, useState } from 'react'
import { Panel } from '@/components/Panel'
import { Boxes } from '@/features/notebook/Boxes'
import { Days } from '@/features/notebook/Days'
import { DownTheLine } from '@/features/notebook/DownTheLine'
import { MapEdge } from '@/features/notebook/MapEdge'
import { People } from '@/features/notebook/People'
import { Tabs } from '@/features/notebook/Tabs'
import { VillageMap } from '@/features/notebook/VillageMap'

/** Who needs what, what day it is and what is coming, what is in the post, and where everything is. The clock stops while it is open. */
export function NotebookPanel({ page: { tab: startsOn }, shown, style, play }: PageProps<'notebook'>) {
  const [tab, setTab] = useState<Tab>(startsOn ?? 'people')
  const page = useRef<HTMLDivElement>(null)

  // Each tab starts at the top. The map starts at you, like any map.
  useLayoutEffect(() => {
    const scroller = page.current?.parentElement
    if (!scroller)
      return
    scroller.scrollTop = 0
    const you = page.current!.querySelector('[aria-current="location"]')
    if (you)
      scroller.scrollTop = you.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientHeight * 0.58
  }, [tab])

  // Shutting the slip comes back to the boxes, where it was opened from.
  const fillInASlip = () => {
    play.open({ kind: 'notebook', tab: 'boxes' })
    play.open({ kind: 'ordering' })
  }

  // And so does shutting either of the pages that are kept at the back of it.
  const turnTo = (kind: 'finds' | 'drawings') => {
    play.open({ kind: 'notebook', tab })
    play.open({ kind })
  }
  const lookAtTheFinds = () => turnTo('finds')
  const [hasFinds, hasDrawings] = [hasBeenToTheBeach(shown.save), shown.save.designs.length > 0]
  // All three have to fit across the smallest phone in the largest words.
  const besideClose = `btn btn-outline ${hasFinds && hasDrawings ? 'px-1.5' : 'px-3'}`

  // And shutting a place’s page comes back to the map.
  const lookAt = (set: MapSet) => {
    play.open({ kind: 'notebook', tab: 'map' })
    play.open({ kind: 'set', set })
  }

  const readOn = (kind: 'story' | 'book') => {
    play.open({ kind: 'notebook', tab: 'map' })
    play.open({ kind })
  }

  return (
    <Panel
      title="Notebook"
      beside={dayAndMonth(shown.save.day)}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          {hasFinds ? <button type="button" className={besideClose} onClick={lookAtTheFinds}>Finds</button> : null}
          {hasDrawings ? <button type="button" className={besideClose} onClick={() => turnTo('drawings')}>Drawings</button> : null}
          <button type="button" className="btn btn-primary flex-1 px-1" onClick={play.closePage}>{hasDrawings ? 'Close' : 'Close the notebook'}</button>
        </>
      )}
    >
      <div ref={page}>
        <Tabs value={tab} onChange={setTab} />
        {tab === 'people' ? <People shown={shown} onShow={play.follow} /> : null}
        {tab === 'days' ? <Days save={shown.save} here={shown.room} /> : null}
        {tab === 'boxes' ? <Boxes save={shown.save} onSlip={fillInASlip} onTakeApart={id => play.act(before => plateBack(before, id), true)} /> : null}
        {tab === 'map'
          ? (
              <>
                <VillageMap shown={shown} onLook={lookAt} onFinds={lookAtTheFinds} />
                <DownTheLine shown={shown} onLook={lookAt} onRide={play.catchRailcar} />
                <MapEdge save={shown.save} onStory={() => readOn('story')} onBook={() => readOn('book')} />
              </>
            )
          : null}
      </div>
    </Panel>
  )
}

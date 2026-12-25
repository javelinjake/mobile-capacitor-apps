import type { Gift, Relative, TreeRow, TreeView } from '@ld/mother-dough-core'
import type { ReactNode } from 'react'
import { FAMILY, FIRST_LOOK, labelOf } from '@ld/mother-dough-core'
import { Fragment } from 'react'
import { useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { piecesFrom } from '@/lib/places'

/** How far across a row the middle of a jar is, as a percentage. */
const middleOf = (place: number, across: number) => (place + 0.5) / across * 100

interface Place { key: string, node: ReactNode }

interface TreeProps {
  view: TreeView
  /** Pieces sent and not opened yet. They hang under this player's own jar. */
  waiting: readonly Gift[]
  onRelative: (relative: Relative) => void
  onGift: (gift: Gift) => void
}

/** Four rows at most: where he came from, his aunts and uncles, everybody from the same jar, and his own pieces. */
export function Tree({ view, waiting, onRelative, onGift }: TreeProps) {
  const lastRow = view.rows.length - 1
  const rows = view.rows.map((row, depth) => ({
    ...placesOf(row, depth === lastRow ? waiting : [], onRelative, onGift, view.focus.id),
    label: labelFor(depth - lastRow),
  })).filter(({ places }) => places.length > 0)

  return (
    <div className="my-auto flex flex-col">
      {rows.map(({ places, via, label }, depth) => (
        <Fragment key={label}>
          {depth > 0 ? <Joins from={middleOf(rows[depth - 1]!.via, rows[depth - 1]!.places.length)} to={places.map((_, place) => middleOf(place, places.length))} /> : null}
          <ul aria-label={label} className="flex" data-via={via}>
            {places.map(({ key, node }) => <li key={key} className="flex min-w-0 flex-1 justify-center">{node}</li>)}
          </ul>
        </Fragment>
      ))}
    </div>
  )
}

function labelFor(stepsUp: number): string {
  return ['His own pieces', 'From the same jar as him', 'Where he came from', 'Before that'][-stepsUp]!
}

/** What goes across a row: the jars, one gift that is still waiting, and how many more there are. */
function placesOf({ shown, hidden, via }: TreeRow, waiting: readonly Gift[], onRelative: (relative: Relative) => void, onGift: (gift: Gift) => void, focus: string): { places: Place[], via: number } {
  const gift = waiting.at(-1)
  const room = gift ? FAMILY.acrossTheTree - 1 : FAMILY.acrossTheTree
  const jars = shown.slice(0, room)
  const more = hidden + shown.length - jars.length
  const places: Place[] = jars.map(relative => ({ key: relative.id, node: <RelativeJar relative={relative} isFocus={relative.id === focus} onPress={() => onRelative(relative)} /> }))
  if (gift)
    places.push({ key: gift.code, node: <WaitingJar count={waiting.length} onPress={() => onGift(gift)} /> })
  if (more > 0 && jars[0]?.parent)
    places.push({ key: 'more', node: <More count={more} from={jars[0].parent} /> })
  return { places, via: Math.max(0, jars.findIndex(({ id }) => id === via)) }
}

/** The lines from one jar down to its pieces, with the corners rounded off. */
function Joins({ from, to }: { from: number, to: readonly number[] }) {
  const line = 'absolute border-crust'
  return (
    <div className="relative h-7 shrink-0" aria-hidden="true">
      <span className={`${line} left-0 top-0 h-[calc(50%+2px)] border-l-4`} style={{ left: `calc(${from}% - 2px)` }} />
      {to.map((place) => {
        if (Math.abs(place - from) < 0.5)
          return <span key={place} className={`${line} bottom-0 top-1/2 border-l-4`} style={{ left: `calc(${place}% - 2px)` }} />
        const isLeft = place < from
        return (
          <span
            key={place}
            className={`${line} bottom-0 top-1/2 border-t-4 ${isLeft ? 'rounded-tl-[10px] border-l-4' : 'rounded-tr-[10px] border-r-4'}`}
            style={{ left: `calc(${Math.min(place, from)}% - 2px)`, width: `calc(${Math.abs(place - from)}% + 4px)` }}
          />
        )
      })}
    </div>
  )
}

function Labelled({ name, under, isFocus = false, more, onPress, children }: { name: string, under: string, isFocus?: boolean, /** Said, but not written: what the picture shows. */ more?: string, onPress: () => void, children: ReactNode }) {
  return (
    <button type="button" className={`flex w-full min-w-0 max-w-28 flex-col items-center rounded-[1.25rem] py-1.5 ${isFocus ? 'bg-base-100' : ''}`} onClick={onPress}>
      {children}
      <span className={`big-words mt-1 max-w-full break-words text-center ${name.length > 9 ? 'text-[0.9375rem]' : 'text-[1.1875rem]'}`}>{name}</span>
      <span className="max-w-full truncate text-[0.9375rem] font-bold leading-snug">{under}</span>
      {more ? <span className="sr-only">{more}</span> : null}
    </button>
  )
}

function RelativeJar({ relative, isFocus, onPress }: { relative: Relative, isFocus: boolean, onPress: () => void }) {
  const { name, under } = labelOf(relative)
  // A founder has nobody to feed him, and is always well. It is only a story.
  const isWell = relative.living || relative.founder !== undefined
  return (
    <Labelled name={name} under={under} isFocus={isFocus} more={isWell ? undefined : 'Not fed for a while'} onPress={onPress}>
      <Jar look={relative.look} level={isWell ? 0.8 : 0} mood={isWell ? 'rising' : 'neglected'} className="h-17" />
    </Labelled>
  )
}

function WaitingJar({ count, onPress }: { count: number, onPress: () => void }) {
  const under = count === 1 ? 'Not opened' : `${count} not opened`
  return (
    <Labelled name="Unnamed" under={under} more="See the link" onPress={onPress}>
      <Jar look={FIRST_LOOK} level={0.4} mood="justFed" className="h-17 opacity-70" />
    </Labelled>
  )
}

function More({ count, from }: { count: number, from: string }) {
  const navigate = useNavigate()
  return (
    <button type="button" className="flex min-h-20 w-full max-w-28 flex-col items-center justify-center self-center rounded-[1.25rem] px-1" onClick={() => void navigate(piecesFrom(from))}>
      <span className="big-words text-2xl">{`+${count}`}</span>
      <span className="text-[0.9375rem] font-bold">See them all</span>
    </button>
  )
}

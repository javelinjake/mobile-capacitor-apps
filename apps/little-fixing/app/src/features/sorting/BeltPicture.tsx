import type { Bit, Tub } from '@ld/little-fixing-core'
import type { CSSProperties, Ref } from 'react'
import type { SortingLayout, Spot } from './layout'
import { bitWords, tubNames, TUBS } from '@ld/little-fixing-core'
import { useMemo, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { BELT } from '@/world/art/beach/tubs'
import { iconUrl } from '@/world/art/icons'
import { BIT, layoutFor, mouthOf, tubFor } from './layout'
import { backUrl, beltUrl, bitUrl, rollersUrl, tubUrl } from './pictures'
import { useBit } from './use-bit'

/** How many of what went in still show at the top of a tub. */
const SHOWN = 4
/** Where each of those lies, across the mouth from the middle and down, in art pixels. */
const HEAP: Spot[] = [{ x: -15, y: 3 }, { x: 1, y: 4 }, { x: -8, y: 1 }, { x: 8, y: 2 }]

/** A bit on its way through the air, after you have let go of it. The next one is already coming along. */
export interface Flying { key: number, bit: string, tub: Tub, from: Spot }

/**
 * Dov's belt with the ten coming along it, and the three tubs. A bit can be dragged into a tub, or thrown at one, and a
 * tub can be pressed. Tapping a bit turns it over.
 */
export function BeltPicture({ ref, box, pixel, ten, into, isTurned, isCalm, onTurn, onPut }: {
  ref: Ref<HTMLDivElement>
  box: { width: number, height: number }
  /** Points to one art pixel. */
  pixel: number
  ten: readonly Bit[]
  /** The tub each one so far has gone in. */
  into: readonly Tub[]
  isTurned: boolean
  isCalm: boolean
  onTurn: () => void
  onPut: (tub: Tub) => void
}) {
  const layout = useMemo(() => layoutFor(Math.ceil(box.width / pixel), Math.ceil(box.height / pixel)), [box, pixel])
  const [over, setOver] = useState<Tub | null>(null)
  const [flying, setFlying] = useState<Flying | null>(null)
  const { bit: home, next: waiting } = layout
  const now = ten[into.length]
  const next = ten[into.length + 1]

  /** Where the middle of the bit is, in art pixels, when it has been moved this many points. */
  const middleOf = (moved: Spot) => ({ x: home.x + BIT / 2 + moved.x / pixel, y: home.y + BIT / 2 + moved.y / pixel })

  function put(tub: Tub, moved: Spot = { x: 0, y: 0 }) {
    if (!now)
      return
    if (!isCalm)
      setFlying({ key: into.length, bit: bitUrl(now.id, isTurned), tub, from: { x: home.x + moved.x / pixel, y: home.y + moved.y / pixel } })
    setOver(null)
    onPut(tub)
  }

  // Every button in the app is felt when it is pressed. A phone makes no press out of a bit, so this does it for that.
  const { moved, handlers } = useBit({
    onTap() {
      haptics.tick()
      onTurn()
    },
    onMove: to => setOver(tubFor(layout, middleOf(to))),
    onLetGo(to, speed) {
      const tub = tubFor(layout, middleOf(to), speed, pixel)
      setOver(null)
      if (tub) {
        haptics.tick()
        put(tub, to)
      }
    },
  })

  const place = ({ x, y }: Spot, wide: number, tall: number): CSSProperties => ({ left: x * pixel, top: y * pixel, width: wide * pixel, height: tall * pixel })
  const wide = layout.width
  return (
    <div ref={ref} className="lf-sorting" data-testid="belt">
      <img alt="" src={backUrl(wide, layout.height, layout.belt + BELT - 14)} style={place({ x: 0, y: 0 }, wide, layout.height)} />
      <div key={`belt ${into.length}`} className={into.length > 0 ? 'lf-belt lf-belt-goes' : 'lf-belt'} style={{ ...place({ x: 0, y: layout.belt }, wide, BELT), 'backgroundImage': `url(${beltUrl()})`, 'backgroundSize': `${16 * pixel}px ${BELT * pixel}px`, '--lf-dot': `${pixel}px` } as CSSProperties} />
      <img alt="" src={rollersUrl(wide)} style={place({ x: 0, y: layout.belt + BELT - 11 }, wide, 11)} />
      {next ? <img key={`next ${into.length}`} alt="" src={bitUrl(next.id, false)} className={into.length > 0 ? 'lf-comes' : undefined} style={{ ...place(waiting, BIT, BIT), '--lf-from': `${(waiting.x - home.x) * pixel}px` } as CSSProperties} /> : null}

      {TUBS.map((tub, index) => {
        const x = layout.lefts[index]!
        const inside = ten.filter((_, at) => into[at] === tub).slice(-SHOWN)
        return (
          <OneTub
            key={tub}
            tub={tub}
            isLit={moved !== null && over === tub}
            hasJust={into.at(-1) === tub ? into.length : 0}
            isOff={!now}
            layout={layout}
            pixel={pixel}
            left={x}
            inside={inside}
            flying={flying?.tub === tub ? flying : null}
            onLanded={() => setFlying(null)}
            onPress={() => put(tub)}
          />
        )
      })}

      {now
        ? (
            // One button for all ten, so whoever is on it with a keyboard is still on it when the next one comes.
            <button
              type="button"
              // Only this: a phone makes no click for anything that has it, and a tub is pressed with one.
              data-hold
              className="lf-bit"
              data-held={moved ? true : undefined}
              aria-label={isTurned ? `Turn it back. ${bitWords[now.id]!.is}` : `Turn over ${bitWords[now.id]!.looks}`}
              style={{ ...place(home, BIT, BIT), 'transform': moved ? `translate(${moved.x}px, ${moved.y}px)` : undefined, '--lf-from': `${(waiting.x - home.x) * pixel}px` } as CSSProperties}
              {...handlers}
              onClick={(event) => {
                // A thumb has been dealt with by now. This is Enter, or a screen reader.
                if (event.detail === 0)
                  onTurn()
              }}
            >
              <span key={into.length} className={into.length > 0 ? 'lf-comes' : undefined}>
                <img key={String(isTurned)} alt="" draggable={false} className={isTurned ? 'lf-turned' : undefined} src={bitUrl(now.id, isTurned)} />
              </span>
            </button>
          )
        : null}
    </div>
  )
}

function OneTub({ tub, isLit, hasJust, isOff, layout, pixel, left, inside, flying, onLanded, onPress }: {
  tub: Tub
  /** The bit is over it, so this is where it will go. */
  isLit: boolean
  /** Something has just gone in. A new number each time. */
  hasJust: number
  isOff: boolean
  layout: SortingLayout
  pixel: number
  left: number
  inside: readonly Bit[]
  flying: Flying | null
  onLanded: () => void
  onPress: () => void
}) {
  const { wide, tall, top } = layout.tub
  const mouth = mouthOf(layout, tub)
  return (
    <button
      type="button"
      className="lf-tub"
      data-lit={isLit || undefined}
      disabled={isOff}
      style={{ left: left * pixel, top: top * pixel, width: wide * pixel, height: tall * pixel }}
      onClick={onPress}
    >
      <img alt="" src={tubUrl(tub, 'back', wide, tall)} />
      {inside.map((bit, index) => (
        <img
          key={HEAP[index]!.x}
          alt=""
          className="lf-tub-bit"
          src={iconUrl(bit.id)}
          style={{ left: (wide / 2 + HEAP[index]!.x) * pixel, top: HEAP[index]!.y * pixel, width: 14 * pixel, height: 14 * pixel }}
        />
      ))}
      {flying
        ? (
            <img
              key={flying.key}
              alt=""
              src={flying.bit}
              className="lf-flying"
              onAnimationEnd={onLanded}
              style={{
                'left': (mouth.x - left) * pixel,
                'top': (mouth.y - top) * pixel,
                'width': BIT * pixel,
                'height': BIT * pixel,
                '--lf-from-x': `${(flying.from.x - mouth.x) * pixel}px`,
                '--lf-from-y': `${(flying.from.y - mouth.y) * pixel}px`,
              } as CSSProperties}
            />
          )
        : null}
      <img key={hasJust} alt="" className={hasJust ? 'lf-tub-front lf-tub-gulps' : 'lf-tub-front'} src={tubUrl(tub, isLit ? 'lit' : 'front', wide, tall)} />
      <span className="lf-tub-name">{tubNames[tub]}</span>
    </button>
  )
}

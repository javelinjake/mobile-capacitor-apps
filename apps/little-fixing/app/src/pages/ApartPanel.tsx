import type { BreakId } from '@ld/little-fixing-core'
import type { KeyboardEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import { apart, breakCalled, BREAKS, kerb, kerbWords, pulledAt, saidWhy } from '@ld/little-fixing-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { RoomFor } from '@/components/RoomFor'
import { directionOf, nextAlong, nextOver } from '@/features/apart/arrows'
import { Mat } from '@/features/apart/Mat'
import { MatPicture } from '@/features/apart/MatPicture'
import { useBits } from '@/features/apart/use-bits'
import { WhyIcons } from '@/features/apart/WhyIcons'
import { capital, saidOf, saidOfWhy } from '@/features/apart/words'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'
import { BITS } from '@/world/art/apart'
import { paintCloseUp, paintKept } from '@/world/art/apart/close'

/** Taking it to bits, then looking at the bit that failed, then what it was, and then what you have got for it. */
type Step = 'bits' | 'why' | 'answer' | 'kept'
/** Milliseconds for three screws to drop into the jar, and the lid to go on. `apart-jar` is drawn to go with it. */
const INTO_THE_JAR = 1100

/**
 * Something off the kerb, on the bench in your room. Nothing on this page can go wrong: what is held only creaks, what is
 * off goes to a place of its own, and you can walk away half way through and find it as you left it.
 */
export function ApartPanel({ page, shown: { save }, style, play }: PageProps<'apart'>) {
  const thing = apart.thingCalled(page.thing)!
  const art = BITS[thing.id]!
  const isCalm = useCalm()
  // Whose turn it is only changes once this one is done, and by then the page has everything it needs of its own.
  const isOnTop = kerb.onTheBench(save)[0]?.id === thing.id
  const bits = useBits(thing, isOnTop ? save.apart.off : [], id => play.act(before => pulledAt(before, id), true))
  const { pulls } = bits
  const isInBits = apart.isInBits(thing, pulls)
  const [step, setStep] = useState<Step>('bits')
  const [wrong, setWrong] = useState<BreakId | null>(null)
  const [isFirst] = useState(save.apart.done.length === 0)
  const kind = breakCalled(thing.failed.how)

  const whole = useRef<HTMLDivElement>(null)
  /** With the arrow keys: where they have got to, and whether anybody is using them. */
  const [chosen, setChosen] = useState<string | null>(null)
  const [isByKey, setByKey] = useState(false)
  const seen = apart.inSight(thing, pulls)
  const at = seen.some(({ id }) => id === chosen) ? chosen : seen[0]?.id ?? null
  const picks = useMemo(() => apart.pickFrom(save, thing), [save, thing])
  const [chosenWhy, setChosenWhy] = useState<BreakId | null>(null)

  const onPage = (what: string) => whole.current?.closest<HTMLElement>('[role="dialog"]')?.querySelector<HTMLElement>(what)
  function focusOn(id: string) {
    onPage(`[data-piece="${id}"]`)?.focus()
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const direction = directionOf(event.key)
    if (!direction)
      return
    if (step === 'why') {
      event.preventDefault()
      const next = nextAlong(picks, chosenWhy, direction)
      setChosenWhy(next)
      return onPage(`[data-why="${next}"]`)?.focus()
    }
    if (step !== 'bits' || isInBits)
      return
    event.preventDefault()
    const placed = seen.map(piece => ({ id: piece.id, at: apart.whereItIs(piece, pulls) }))
    // The first press only shows where you are.
    const to = isByKey ? nextOver(placed, at, direction) : at
    setByKey(true)
    if (to) {
      setChosen(to)
      focusOn(to)
    }
  }

  // What you had just pressed is off, or gone with the rest of that page. Whoever is using the keyboard goes on from the next one.
  useEffect(() => {
    if (document.activeElement && document.activeElement !== document.body)
      return
    const page = whole.current?.closest<HTMLElement>('[role="dialog"]')
    const next = step === 'bits' ? page?.querySelector<HTMLElement>(`[data-piece="${at ?? apart.FAILED}"]`) : null
    ;(next ?? page)?.focus({ preventScroll: true })
  }, [pulls, step, at])

  function lookCloser() {
    sound.play('page')
    setStep('why')
  }
  function say(how: BreakId) {
    haptics.tick('light')
    if (how !== thing.failed.how) {
      sound.play('apart-not')
      return setWrong(how)
    }
    sound.play('apart-yes')
    // Kept at once, so closing the page while you read what it was loses nothing.
    play.act(before => saidWhy(before, how), true)
    setStep('answer')
  }
  function takeThem() {
    sound.play('apart-jar')
    setStep('kept')
  }

  const { jar } = save.apart
  const paintIt = useCallback((room: { width: number, height: number }) => paintCloseUp(thing, art, room), [thing, art])
  const paintGot = useCallback((room: { width: number, height: number }, through: number) => paintKept(thing, jar, room, through), [thing, jar])
  const picture = (
    <div ref={whole} className="size-full" onPointerDownCapture={() => setByKey(false)}>
      {step === 'bits' ? <Mat thing={thing} bits={bits} chosen={at} isShown={isByKey} isCalm={isCalm} onChoose={setChosen} onFailed={lookCloser} /> : null}
      {step === 'why' || step === 'answer' ? <MatPicture name="close-up" label={`${capital(thing.failed.name)}, under a magnifying glass. ${kind.tell}`} paint={paintIt} isFine /> : null}
      {step === 'kept' ? <MatPicture name="kept" label={`A drawing of ${thing.makes}, and your jar, with ${jar} in it`} paint={paintGot} takes={isCalm ? 0 : INTO_THE_JAR} /> : null}
    </div>
  )

  const words = {
    bits: { saying: bits.saying, longest: saidOf(thing) },
    why: { saying: wrong ? kerbWords.notThat[wrong] : kerbWords.askWhy(thing), longest: saidOfWhy(thing) },
    answer: { saying: kerbWords.rightAnswer(thing, kind.name), longest: saidOfWhy(thing) },
    kept: { saying: kerbWords.keptDrawing(thing), longest: kerbWords.keptDrawing(thing) },
  }[step]
  /** What to print it in next time, once you have got it right. */
  const toUse = step === 'answer' ? kind.next : null

  return (
    <MatPage
      title={capital(thing.name)}
      picture={picture}
      saying={words.saying}
      longest={words.longest}
      style={style}
      isCalm={isCalm}
      onClose={play.closePage}
      onKeyDown={onKeyDown}
      foot={(
        <>
          {step === 'bits' && !isInBits ? <button type="button" className="btn btn-outline flex-1" onClick={play.closePage}>Leave it for now</button> : null}
          {step === 'bits' && isInBits ? <button type="button" className="btn btn-primary flex-1" onClick={lookCloser}>Look closer</button> : null}
          {step === 'why' ? <button type="button" className="btn btn-outline flex-1" onClick={() => setStep('bits')}>Back to the bits</button> : null}
          {step === 'answer' ? <button type="button" className="btn btn-primary flex-1" onClick={takeThem}>Tidy up</button> : null}
          {step === 'kept' ? <button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Done</button> : null}
        </>
      )}
    >
      {step === 'why' || step === 'answer'
        ? (
            // The answer comes where the question was, in the same amount of room.
            <div className="grid text-lg [&>*]:[grid-area:1/1]">
              <RoomFor longest={BREAKS.map(({ next }) => next).filter(next => next !== toUse)}><p>{toUse}</p></RoomFor>
              <div key={step} inert={step === 'answer'} className={step === 'answer' ? 'invisible' : 'self-start'}><WhyIcons picks={picks} wrong={wrong} chosen={step === 'why' ? chosenWhy : null} onPick={say} /></div>
            </div>
          )
        : null}
      {step === 'kept' ? <p className="text-lg">{kerbWords.forTheJar(apart.FOR_THE_JAR, isFirst)}</p> : null}
    </MatPage>
  )
}

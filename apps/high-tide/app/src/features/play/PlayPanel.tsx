import type { Choice } from './EndPanel'
import type { Play } from './use-play'
import type { Spade } from './use-spade'
import type { Ground } from '@/lib/ground'
import { beachAfter, canSkip, numberOf, skipBeach, starsFor } from '@ld/high-tide-core'
import { useNavigate } from 'react-router'
import { Stars } from '@/components/Stars'
import { beachClipPlace, BEACHES, beachPlace, dailyClipPlace, dailyPlace, SETTINGS } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { maybeShowAd } from '@/lib/services/ads'
import { inWords, lostWords, nextTry, wonWords } from '@/lib/words'
import { DigPanel } from './DigPanel'
import { EndPanel } from './EndPanel'
import { TidePanel } from './TidePanel'

const WORDS = 'text-[1.1875rem] leading-snug'

/** Whichever panel goes with what is happening: digging, the tide, how it ended, or a pause in any of them. */
export function PlayPanel({ ground, play, spade, onTide }: { ground: Ground, play: Play, spade: Spade, onTide: () => void }) {
  const { beach } = ground
  const { phase, scoops, ending, wave, percent } = play.view
  const save = useSave()
  const navigate = useNavigate()
  const isDaily = ground.kind === 'daily'

  /** To the next beach, or to the list when there is not one open. */
  function moveOn(isAfterAd = false) {
    const after = isDaily ? undefined : beachAfter(game.getView().save, beach)
    void navigate(after ? beachPlace(after.id) : BEACHES, { replace: true, state: { isAfterAd } })
  }

  const list: Choice = isDaily
    ? { label: 'Today’s beach', onPress: () => void navigate(dailyPlace(ground.date), { replace: true }) }
    : { label: 'All beaches', onPress: () => void navigate(BEACHES) }
  const share: Choice = { label: 'Share the clip', onPress: () => void navigate(isDaily ? dailyClipPlace(ground.date) : beachClipPlace(ground.id)) }

  // Another go is on clean sand. Somebody who only wants to move one wall can still ask for what they dug.
  const keep: Choice[] = scoops.length > 0 ? [{ label: 'Keep my digging', onPress: play.goBack }] : []

  if (play.isPaused) {
    const carryOn = () => play.setPaused(false)
    const andCarryOn = (action: () => void) => () => {
      action()
      carryOn()
    }
    const change = [
      ...(phase === 'tide' ? [{ label: 'Stop and change it', onPress: andCarryOn(play.goBack) }] : []),
      ...(scoops.length > 0 ? [{ label: 'Start clean', onPress: andCarryOn(play.clear) }] : []),
    ]
    return <EndPanel key="paused" heading="Paused" main={{ label: 'Carry on', onPress: carryOn }} others={[...change, list, { label: 'Settings', onPress: () => void navigate(SETTINGS) }]} />
  }

  if (phase === 'digging') {
    return <DigPanel beach={beach} spade={spade} used={scoops.length} isTapping={save.settings.tapInstead} isFirst={numberOf(beach) === 1} onUndo={play.undo} onTide={onTide} />
  }

  if (!ending)
    return <TidePanel wave={wave} of={beach.waves.length} percent={percent} />

  if (phase === 'won') {
    const fewer = nextTry(beach, ending)
    const next: Choice = { label: beachAfter(save, beach) ? 'Next beach' : 'All beaches', onPress: () => void maybeShowAd('after-beach').then(moveOn) }
    return (
      <EndPanel key="won" heading="Still standing" main={isDaily ? { ...list, label: 'See the table' } : next} others={[{ label: fewer ? `Try in ${inWords(fewer)}` : 'Go again', onPress: play.clear }, ...keep, share]}>
        <div className="mt-2"><Stars count={starsFor(beach, ending.left, ending.scoops)} size={56} isPopping /></div>
        <p className={`mt-2 ${WORDS}`}>{wonWords(beach, ending)}</p>
      </EndPanel>
    )
  }

  const skip: Choice = {
    label: 'Skip this beach',
    onPress() {
      game.change(now => skipBeach(now, beach))
      moveOn()
    },
  }
  return (
    <EndPanel key="lost" heading="Washed away" main={{ label: 'Try again', onPress: play.clear }} others={[...keep, share, ...(!isDaily && canSkip(save, beach) ? [skip] : [])]}>
      <p className={`mt-1.5 ${WORDS}`}>{lostWords(ending)}</p>
    </EndPanel>
  )
}

import type { PageProps } from '@/components/page-props'
import type { Shown } from '@/game/shown'
import { giveTicket } from '@ld/little-fixing-core'
import { SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { useState } from 'react'
import { Panel } from '@/components/Panel'
import { Choice } from '@/features/phone/Choice'
import { controlsInShort } from '@/features/phone/control-words'
import { OutsideLinks } from '@/features/phone/OutsideLinks'
import { SHELL_NAMES } from '@/features/phone/shell-words'
import { useFinding } from '@/features/phone/use-ticket'
import { answerCounts, useCounts } from '@/lib/counts'
import { haptics } from '@/lib/feedback'
import { updatePrefs, usePrefs, WORDS } from '@/lib/prefs'
import { IS_DEV_BUILD, ticketOffice } from '@/lib/ticket-store'

const WORDS_WORDS = { normal: 'Normal', large: 'Larger', plain: 'Plain' } as const
/** Each one is written the way it will look. */
const WORDS_LOOKS = { normal: 'lf-look-normal', large: 'lf-look-large', plain: 'lf-look-plain' } as const
/** What the button beside it is for. The price and what it covers are under the rows, where there is room for a whole sentence at the largest words. */
const TICKET = 'If you’ve bought it before'

/** You have set foot in the village since the app opened. Until then what is round you has never been described. */
const isInTheVillage = ({ around }: Shown) => around !== ''

/** "0.1.0 (37)", or nothing when the build does not say. */
function versionWords(): string {
  const { VITE_APP_VERSION: version, VITE_APP_BUILD: build } = import.meta.env
  return version ? `Version ${version}${build ? ` (${build})` : ''}` : ''
}

/** Comfort and access. Everything changes at once: there is nothing to save. */
export function SettingsPanel({ shown, shape, style, play }: PageProps<'settings'>) {
  const prefs = usePrefs()
  const [hasBuzz, setBuzz] = haptics.useSetting()
  const counts = useCounts()
  const [office] = useState(ticketOffice)
  const ticket = useFinding(office, () => play.act(before => ({ save: giveTicket(before), says: [] }), true))
  const hasLeftTitle = isInTheVillage(shown)
  return (
    <Panel
      title="Settings"
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={hasLeftTitle ? play.begin : play.closePage}>{hasLeftTitle ? 'Back to the village' : 'Back'}</button>}
    >
      <div className="lf-settings">
        <div>
          <ul className="lf-rows">
            <SettingsRow label="Controls" description={controlsInShort(prefs, shape)} value="Change" onClick={() => play.open({ kind: 'controls' })} />
          </ul>
          <Choice label="Words" columns="grid-cols-3" options={WORDS} words={WORDS_WORDS} looks={WORDS_LOOKS} value={prefs.words} onChange={words => updatePrefs({ words })} />
          <ul className="lf-rows">
            <SwitchRow label="Always show the way" description="Footprints to your next job" checked={prefs.isLed} onChange={isLed => updatePrefs({ isLed })} />
            <SwitchRow label="Longer days" description="The clock runs at half speed" checked={prefs.hasLongerDays} onChange={hasLongerDays => updatePrefs({ hasLongerDays })} />
            <SwitchRow label="Name the plastic" description="Marks which ones suit the job" checked={prefs.namesPlastic} onChange={namesPlastic => updatePrefs({ namesPlastic })} />
            <SwitchRow label="Steady hands" description="Nothing has to be quick or well timed" checked={prefs.hasSteadyHands} onChange={hasSteadyHands => updatePrefs({ hasSteadyHands })} />
          </ul>
        </div>
        <div>
          <ul className="lf-rows">
            <SwitchRow label="Steady lights" description="No flicker or flashing" checked={prefs.isSteady} onChange={isSteady => updatePrefs({ isSteady })} />
            <SwitchRow label="Sound" checked={prefs.hasSound} onChange={hasSound => updatePrefs({ hasSound })} />
            <SwitchRow label="Music" description="Sound effects stay on" checked={prefs.hasMusic} onChange={hasMusic => updatePrefs({ hasMusic })} />
            <SwitchRow label="Vibration" checked={hasBuzz} onChange={setBuzz} />
          </ul>
          {counts.isOffered
            ? (
                <ul className="lf-rows">
                  <SwitchRow label="Count a few things" description="What you do in the game. No name, no account" checked={counts.isOn} onChange={isYes => void answerCounts(isYes)} />
                </ul>
              )
            : null}
          <ul className="lf-rows">
            <SettingsRow label="Shells" description="The handheld’s plastic" value={SHELL_NAMES[prefs.shell]} onClick={() => play.open({ kind: 'shells' })} />
            {shown.save.hasTicket
              ? <SettingsRow label="The ticket" description="One, for good" value="Yours" />
              : <SettingsRow label="The ticket" description={TICKET} value="I have one" disabled={ticket.isLooking} onClick={ticket.find} />}
          </ul>
          <p>One price, once, for everywhere there is and every new chapter we add.</p>
          <p role="status" className={shown.save.hasTicket ? undefined : 'lf-settings-says'}>{ticket.words}</p>
          <OutsideLinks />
          {IS_DEV_BUILD ? <ul className="lf-rows"><SettingsRow label="Playtest" description="Skip to any part of the year" onClick={() => play.open({ kind: 'playtest' })} /></ul> : null}
          <p className="text-sm text-base-content/70">{versionWords()}</p>
        </div>
      </div>
    </Panel>
  )
}

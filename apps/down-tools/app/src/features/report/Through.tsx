import type { DigState } from '@ld/down-tools-core'
import { SITES } from '@ld/down-tools-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { CentrePanel, Figures } from '@/lib/CentrePanel'
import { metres, money } from '@/lib/game/display'

/** Out of the other side. Shown once for each hole that gets there. */
export function Through({ dig, onDone }: { dig: DigState, onDone: () => void }) {
  const site = SITES[dig.site]!
  const earth = site.id === 'garden'
  return (
    <CentrePanel
      id="through"
      title={earth ? 'You came out of the other side' : 'Right through the Moon'}
      actions={<button type="button" data-press data-testid="through-done" className="dt-key min-h-14 text-xl font-extrabold" onClick={onDone}>Well, that is that done</button>}
    >
      <p className="text-lg leading-snug text-base-content/85">
        {earth
          ? 'It is the sea, a good way south-east of New Zealand. Nobody is about. Dave says he was only having a rest.'
          : 'There is nothing out there. It goes on for ages. Dave would like a lift home.'}
      </p>
      <Figures
        figures={[
          ['How far', metres(site.metres)],
          ['Dave, overtaken', `${formatNumber(dig.dave)} times`],
          ['This hole made', money(dig.earned)],
          ['Holes before it', formatNumber(dig.holes)],
        ]}
      />
      <p className="text-lg font-bold leading-snug text-secondary">
        {earth && dig.through === 0 ? 'Fill this one in and you can dig the Moon next.' : 'Fill it in and you will know three times as much.'}
      </p>
    </CentrePanel>
  )
}

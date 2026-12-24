import type { CompareRow, NotificationPermission, QuietHours } from '@ld/mobile-ui'
import {
  AboutSettings,
  ActionSheet,
  BottomSheet,
  CardStepper,
  CompareGrid,
  CopyField,
  Fab,
  IntroSteps,
  NotificationSettings,
  SettingsGroup,
  SettingsRow,
  SwitchRow,
  WelcomeSettings,
} from '@ld/mobile-ui'
import { Banner, BannerStack, useToast } from '@ld/ui'
import { useState } from 'react'
import { Sample } from '@/components/Showcase'
import { MATES, MORE_MATES, TWENTY } from '@/sample-data'

const ANSWERS: CompareRow[] = [
  {
    id: 'q1',
    label: 'Q1',
    cells: {
      you: { title: 'Kane', value: '£40M' },
      rich: { title: 'Kane', value: '£40M' },
      tom: { title: 'Shearer', value: '£40M' },
      adam: { title: '', locked: true },
      sam: { title: 'Henry', value: '£30M', tone: 'neutral' },
      jo: { title: 'Cole', value: '£12M' },
    },
  },
  {
    id: 'q2',
    label: 'Q2',
    cells: {
      you: { title: 'Phillips', value: '£4M', tone: 'primary' },
      rich: { title: 'Davies', value: '£9M' },
      tom: { title: 'No answer', value: '£50M', tone: 'error' },
      adam: { title: '', locked: true },
      sam: { title: 'Nolan', value: '£6M' },
      jo: { title: 'Campbell', value: '£7M', tone: 'muted' },
    },
  },
  {
    id: 'q3',
    label: 'Q3',
    cells: {
      you: { title: 'Tugay', value: '£1M', tone: 'primary' },
      rich: { title: 'Scholes', value: '£12M' },
      tom: { title: 'Pirès', value: '£18M' },
      adam: { title: '', locked: true },
      sam: { title: 'Dublin', value: '£3M', tone: 'primary' },
      jo: { title: 'Ferdinand', value: '£15M' },
    },
  },
]

const FEES = ['£0M', '£1M', '£4M', '£12M', '£25M', '£40M', '£50M']
const TONES = ['primary', 'primary', 'primary', 'base', 'muted', 'muted', 'error'] as const
/** Three questions for a league of twenty; a few cells carry reactions, one is the row's cheapest. */
const TWENTY_ROWS: CompareRow[] = ['Q1', 'Q2', 'Q3'].map((label, row) => ({
  id: label,
  label,
  cells: Object.fromEntries(TWENTY.map((mate, index) => {
    const pick = (index * 3 + row * 5) % FEES.length
    return [mate.id, index === 7 && row === 0
      ? { title: '', locked: true }
      : {
          title: pick === 6 ? 'Panic' : ['Tugay', 'Dublin', 'Nolan', 'Scholes', 'Hurst', 'Kane', ''][pick],
          value: FEES[pick],
          tone: TONES[pick],
          badge: index % 4 === 1 ? <span className="rounded-full bg-base-100/85 px-1 text-xs">🔥😂+2</span> : undefined,
          marked: index === row + 2,
        }]
  })),
}))

const TOTALS = { label: 'Total', cells: { you: '£45M', rich: '£61M', tom: '£108M', sam: '£39M', jo: '£34M' } }

const STORIES = [
  { id: 's1', top: 'Rich and Jake both', bottom: 'went Kane. £40M each.' },
  { id: 's2', top: 'Tom panic-bought', bottom: 'twice. £100M gone.' },
  { id: 's3', top: 'Jake found a steal', bottom: 'Tugay for £1M.' },
  { id: 's4', top: 'Adam', bottom: 'has not played yet.' },
]

const NOTIFICATION_TYPES = [
  { id: 'daily', label: 'Today\'s five are in', description: 'Once a day, when the questions go live.' },
  { id: 'nudges', label: 'Nudges from mates' },
  { id: 'results', label: 'Full time', description: 'When everyone in a league has played.' },
]

export function MobileSectionMore() {
  const toast = useToast()
  const [enabled, setEnabled] = useState(['daily', 'results'])
  const [quiet, setQuiet] = useState<QuietHours | null>({ start: '22:00', end: '08:00' })
  const [status, setStatus] = useState<NotificationPermission>('prompt')
  const [sounds, setSounds] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [introRun, setIntroRun] = useState(0)
  const [welcomeSound, setWelcomeSound] = useState(true)
  const [welcomeVibration, setWelcomeVibration] = useState(true)
  const [welcomeHints, setWelcomeHints] = useState(true)
  const [showFab, setShowFab] = useState(false)
  const [vibration, setVibration] = useState(true)

  return (
    <>
      <Sample name="CompareGrid" note="A real table; first column pinned; more than four people scroll sideways. Tap a cell.">
        <CompareGrid
          caption="Answers in The Lads"
          columns={MATES}
          rows={ANSWERS}
          totals={TOTALS}
        />
        <CompareGrid
          caption="Answers in Work five-a-side"
          columns={MORE_MATES}
          rows={ANSWERS.map(row => ({
            ...row,
            cells: Object.fromEntries(Object.entries(row.cells).map(([id, cell]) => [id, { ...cell, onSelect: cell.locked ? undefined : () => toast.push(`${id}: ${String(cell.title)}`), selectLabel: `${id}'s answer to ${row.id}` }])),
          }))}
          totals={TOTALS}
        />
      </Sample>

      <Sample name="CompareGrid, a league of twenty" note="Fixed column widths, so a badge (reactions) or a longer value changes no sizes. Your column pinned beside the labels; the fade at the right shows there is more.">
        <CompareGrid caption="Answers in a league of twenty" columns={TWENTY} rows={TWENTY_ROWS} pinnedColumn="m0" />
      </Sample>

      <Sample name="CardStepper" note="Swipe (scroll snap), the next card peeks in, pips jump to a card, Next wraps, arrow keys step while the strip has focus. hint edges it sideways once.">
        <CardStepper
          hint
          label="Stories from today"
          counter={(index, total) => `Story ${index + 1} of ${total}`}
          nextLabel="Next story"
          cards={STORIES.map(story => ({
            id: story.id,
            content: (
              <BannerStack className="py-1">
                <Banner tone="neutral" size="md" motion="none">{story.top}</Banner>
                <Banner tone="primary" size="md" motion="none">{story.bottom}</Banner>
              </BannerStack>
            ),
          }))}
          footer={index => `Up next: ${STORIES[(index + 1) % STORIES.length]?.top ?? ''}`}
        />
      </Sample>

      <Sample name="CardStepper compact" note="For a strip above something else: smaller cards, and the counter beside the pips, so it is a line shorter.">
        <CardStepper
          compact
          label="Stories from today"
          counter={(index, total) => `Story ${index + 1} of ${total}`}
          nextLabel="Next story"
          cards={STORIES.map(story => ({
            id: story.id,
            content: (
              <BannerStack className="py-1">
                <Banner tone="neutral" size="xs" motion="none">{story.top}</Banner>
                <Banner tone="primary" size="sm" motion="none">{story.bottom}</Banner>
              </BannerStack>
            ),
          }))}
          footer={index => `Up next: ${STORIES[(index + 1) % STORIES.length]?.top ?? ''}`}
        />
      </Sample>

      <Sample name="SettingsGroup / SwitchRow / SettingsRow">
        <SettingsGroup label="Game" footer="Sounds play only while the app is open.">
          <SwitchRow label="Sounds" description="Whistles and the crowd." checked={sounds} onChange={setSounds} />
          <SwitchRow label="Vibration" description="In an app, createHapticsPreference (@ld/native) keeps this switch." checked={vibration} onChange={setVibration} />
          <SwitchRow look="tick" label="Sounds, as a tick box" description={'look="tick", for settings made to look like a paper form.'} checked={sounds} onChange={setSounds} />
          <SettingsRow label="Language" value="English" onClick={() => toast.push('Language')} />
          <SettingsRow label="Delete account" destructive onClick={() => toast.push('Delete')} />
        </SettingsGroup>
      </Sample>

      <Sample name="AboutSettings" note="Ends every app's Settings. A link shows only once its address is set (Terms has none here), then the version and any notes.">
        <AboutSettings
          links={[
            { label: 'Privacy policy', url: 'https://example.com/privacy' },
            { label: 'Terms', url: null },
            { label: 'Support', url: 'https://example.com/support' },
          ]}
          version="1.4.0"
          build="37"
          platform="web"
          notes={['Facts from Wikipedia, CC BY-SA 4.0.']}
          onOpen={url => toast.push(`Open ${url}`)}
        />
      </Sample>

      <Sample name="NotificationSettings" note="Permission row when not granted, a switch per type, quiet hours in a sheet.">
        <label className="flex items-center gap-2 text-sm">
          Permission
          <select className="select select-sm" value={status} onChange={event => setStatus(event.target.value as NotificationPermission)}>
            <option value="prompt">prompt</option>
            <option value="granted">granted</option>
            <option value="denied">denied</option>
            <option value="unsupported">unsupported</option>
          </select>
        </label>
        <NotificationSettings
          types={NOTIFICATION_TYPES}
          enabled={enabled}
          onToggle={(id, on) => setEnabled(current => (on ? [...current, id] : current.filter(item => item !== id)))}
          quietHours={quiet}
          onQuietHoursChange={setQuiet}
          status={status}
          onEnable={() => setStatus('granted')}
        />
      </Sample>

      <Sample name="CopyField">
        <CopyField
          label="Invite link"
          value="https://undisclosedfee.app/join/LADS-4821"
          onShare={() => toast.push('Share sheet')}
          onCopied={() => toast.push('Link copied', 'success')}
        />
      </Sample>

      <Sample name="IntroSteps" note="A first-run explanation: one card at a time, Skip, and the app's own action on the last card. Its buttons sit in a footer that never scrolls. Show it once (createSeenFlag) and keep a way back to it in Settings.">
        <div className="flex h-96 flex-col overflow-hidden border-2 border-base-300 bg-base-200">
          <IntroSteps
            key={introRun}
            label="How to play"
            doneLabel="Play"
            onDone={() => {
              toast.push('Done: now the first question is asked for')
              setIntroRun(run => run + 1)
            }}
            steps={[
              { id: 'five', title: 'Five a day', body: <p>Five questions, 30 seconds each. Any right answer counts.</p> },
              { id: 'cheap', title: 'Rare is cheap', body: <p>The answer everyone gives costs the most. One nobody thinks of is free.</p> },
              { id: 'win', title: 'Lowest spend wins', body: <p>Your five add up. Lowest tops the league.</p> },
            ]}
          />
        </div>
      </Sample>

      <Sample name="WelcomeSettings" note="First-run choices before the app starts: the app's own rows, each already on the recommended setting, so Continue is the only tap needed. Show it once (createSeenFlag), only choices also in Settings, and leave out what the phone decides (reduced motion). An app can turn it off.">
        <div className="flex h-96 flex-col overflow-hidden border-2 border-base-300 bg-base-200">
          <WelcomeSettings title="Before you start" intro="A few choices for this phone." onDone={() => toast.push('Done: now the app starts')}>
            <SwitchRow label="Sound effects" description="Matches, packs and buttons" checked={welcomeSound} onChange={setWelcomeSound} />
            <SwitchRow label="Vibration" description="A light tick on buttons" checked={welcomeVibration} onChange={setWelcomeVibration} />
            <SwitchRow label="Show hints" description="A finger on the next thing to tap" checked={welcomeHints} onChange={setWelcomeHints} />
          </WelcomeSettings>
        </div>
      </Sample>

      <Sample name="BottomSheet / ActionSheet / Fab" note="Escape closes; focus moves in, Tab stays inside, and focus goes back.">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm" onClick={() => setSheetOpen(true)}>Open sheet</button>
          <button type="button" className="btn btn-sm" onClick={() => setActionsOpen(true)}>Open actions</button>
          <button type="button" className="btn btn-sm" onClick={() => setShowFab(value => !value)}>
            {showFab ? 'Hide' : 'Show'}
            {' '}
            Fab
          </button>
        </div>
        <BottomSheet open={sheetOpen} title="About this league" onClose={() => setSheetOpen(false)}>
          <p>Four mates, five questions a day. Lowest spend wins.</p>
        </BottomSheet>
        <ActionSheet
          open={actionsOpen}
          title="The Lads"
          onClose={() => setActionsOpen(false)}
          actions={[
            { label: 'Invite', description: 'Send the link to a mate', onSelect: () => toast.push('Invite') },
            { label: 'Members', onSelect: () => toast.push('Members') },
            { label: 'Start the season', description: 'Needs two more mates', disabled: true, onSelect: () => {} },
            { label: 'Leave league', onSelect: () => toast.push('Left'), destructive: true },
          ]}
        />
        {showFab ? <Fab label="New league" onClick={() => toast.push('New league')} /> : null}
      </Sample>
    </>
  )
}

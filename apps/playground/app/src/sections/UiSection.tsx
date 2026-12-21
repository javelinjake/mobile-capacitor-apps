import { useGameClock, useNow } from '@ld/react-utils'
import {
  Banner,
  BannerStack,
  ConfirmDialog,
  Countdown,
  EmptyState,
  ErrorState,
  ICON_NAMES,
  IconButton,
  InlineAlert,
  LoadingState,
  Meter,
  MotionFade,
  Reveal,
  Stagger,
  StatTile,
  StatusBadge,
  StepPips,
  ThemeToggle,
  Ticker,
  TimerBar,
  useToast,
} from '@ld/ui'
import { useEffect, useState } from 'react'
import { PackageSection, Sample } from '@/components/Showcase'
import { HEADLINES } from '@/sample-data'

const ROUND_MS = 30_000

/** A 30-second answer timer that starts again when it runs out, on a game clock that stops while the tab is hidden. */
function LoopingTimer() {
  const clock = useGameClock()
  const [startedAt, setStartedAt] = useState(() => clock.now())
  // Re-render ten times a second; the time itself comes from the game clock.
  useNow(100)
  const remaining = ROUND_MS - (clock.now() - startedAt)
  // A game-clock timer starts the next round, so a hidden tab does not burn through rounds unseen.
  useEffect(() => clock.after(ROUND_MS - (clock.now() - startedAt), () => setStartedAt(clock.now())), [clock, startedAt])
  return <TimerBar totalMs={ROUND_MS} remainingMs={remaining} warningMs={10_000} />
}

function Feedback() {
  const toast = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [theme, setTheme] = useState('cmyk')
  return (
    <>
      <Sample name="ToastProvider / useToast" note="Top right, inside the safe area. One polite live region, so a screen reader reads each toast once.">
        <div className="flex gap-2">
          <button type="button" className="btn btn-sm" onClick={() => toast.push('Saved')}>Info</button>
          <button type="button" className="btn btn-sm btn-success" onClick={() => toast.push('Signed Kane', 'success')}>Success</button>
          <button type="button" className="btn btn-sm btn-error" onClick={() => toast.push('Could not save', 'error')}>Error</button>
        </div>
      </Sample>
      <Sample name="ConfirmDialog" note="Focus starts on Cancel, Escape cancels, focus returns to the button.">
        <button type="button" className="btn btn-error btn-sm self-start" onClick={() => setConfirmOpen(true)}>Leave league…</button>
        <ConfirmDialog
          open={confirmOpen}
          title="Leave The Lads?"
          body="Your answers stay, but you drop off the table."
          confirmLabel="Leave"
          onConfirm={() => setConfirmOpen(false)}
          onCancel={() => setConfirmOpen(false)}
        />
      </Sample>
      <Sample name="ThemeToggle / StatusBadge">
        <div className="flex items-center gap-3">
          <ThemeToggle theme={theme} darkTheme="dracula" onToggle={() => setTheme(current => (current === 'dracula' ? 'cmyk' : 'dracula'))} />
          <StatusBadge>Synced</StatusBadge>
          <StatusBadge pending>Pending</StatusBadge>
        </div>
      </Sample>
    </>
  )
}

export function UiSection() {
  const now = useNow()
  // Fixed when the section mounts, so the countdowns count instead of moving with the clock.
  const [deadline] = useState(() => Date.now() + (4 * 3600 + 7 * 60 + 9) * 1000)
  const [soon] = useState(() => Date.now() + 3 * 60 * 1000 + 15_000)

  return (
    <PackageSection id="ui" title="@ld/ui">
      <Sample name="Banner" note="Slanted caption bars. Tones and sizes are theme tokens; the lean is --ld-slant.">
        <BannerStack>
          <Banner tone="error" size="xs" live>Just in</Banner>
          <Banner tone="neutral" size="xl" delay={100}>Today's five</Banner>
          <Banner tone="primary" size="xl" delay={200}>are in</Banner>
        </BannerStack>
        <BannerStack>
          <Banner tone="base" size="sm" delay={300}>Base · sm</Banner>
          <Banner tone="inverse" size="md" delay={350}>Inverse · md</Banner>
          <Banner size="lg" delay={400} as="p">Primary · lg</Banner>
          <Banner size="2xl" delay={450} motion="none">£107M</Banner>
        </BannerStack>
      </Sample>

      <Sample name="Reveal / Stagger" note="Entrance motion with increasing delays. Off under reduced motion.">
        <div className="flex gap-2">
          <Reveal motion="pop" className="badge badge-primary">pop</Reveal>
          <Reveal motion="fade" delay={150} className="badge">fade</Reveal>
          <Reveal motion="slide" delay={300} className="badge badge-neutral">slide</Reveal>
        </div>
        <Stagger className="flex flex-col gap-1" step={80}>
          {['Harry Kane', 'Kevin Phillips', 'No answer', 'Tugay'].map(name => (
            <div key={name} className="bg-base-200 px-4 py-2">{name}</div>
          ))}
        </Stagger>
        <MotionFade className="text-sm text-base-content/70">MotionFade (the original fade preset)</MotionFade>
      </Sample>

      <Sample name="Ticker" note="Screen readers get the list once; reduced motion stops it and it scrolls by hand.">
        <Ticker label="Latest" items={HEADLINES} />
      </Sample>

      <Sample name="Countdown" note="clock (HH:MM:SS) and short (1h 05m / m:ss). Pass `now` from useServerNow.">
        <div className="flex items-end justify-between bg-base-200 p-3">
          <span className="ld-label text-xs text-base-content/70">Window shuts</span>
          <Countdown to={deadline} now={now} className="ld-display text-3xl text-primary" />
        </div>
        <p className="text-sm">
          Short:
          {' '}
          <Countdown to={deadline} format="short" />
          {' · '}
          <Countdown to={soon} format="short" />
        </p>
      </Sample>

      <Sample name="TimerBar" note="Drains over 30 seconds and turns to the error colour under 10 (warningMs, default 5), the seconds pulsing as they tick. Pauses while the tab is hidden.">
        <LoopingTimer />
      </Sample>

      <Sample name="StepPips">
        <div className="flex items-center justify-between">
          <span className="ld-label text-sm text-base-content/70">Question 2 of 5</span>
          <StepPips label="Question 2 of 5" states={['done', 'current', 'todo', 'todo', 'todo']} />
        </div>
        <StepPips shape="square" label="2 of 4 played" states={['done', 'done', 'todo', 'todo']} />
        <StepPips label="All states" states={['done', 'current', 'todo', 'off', 'error']} />
        <StepPips shape="square" collapseAfter={8} label="12 of 20 played" states={Array.from({ length: 20 }, (_, i) => (i < 12 ? 'done' : 'todo'))} />
      </Sample>

      <Sample name="Meter">
        <Meter label="Premier League" value={8} max={10} valueText="8 of 10" />
        <Meter label="World Cups" value={3} max={10} valueText="3 of 10" tone="error" />
        <Meter label="Transfers" value={5} max={10} valueText="50%" tone="neutral" />
      </Sample>

      <Sample name="StatTile">
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Played" value={42} />
          <StatTile label="Best day" value="£31M" />
          <StatTile label="Streak" value={7} />
          <StatTile label="Bargains" value={18} />
        </div>
      </Sample>

      <Sample name="EmptyState / ErrorState / InlineAlert">
        <EmptyState title="No leagues yet" body="Start one and send the link to your mates." />
        <ErrorState title="Could not load the table" body="Check your connection and try again." />
        <InlineAlert>Answers lock at midnight.</InlineAlert>
      </Sample>

      <Sample name="LoadingState" note="Full screen in an app; clipped to a box here.">
        <div className="h-24 overflow-hidden [&>[role=status]]:min-h-full!">
          <LoadingState message="Loading the table…" />
        </div>
      </Sample>

      <Sample name="IconButton" note="A button that is only a picture: 44px square, and always named. The set is share, info and settings.">
        <div className="flex gap-2">
          {ICON_NAMES.map(icon => <IconButton key={icon} icon={icon} label={icon} onClick={() => {}} />)}
          <IconButton icon="settings" label="Settings, outlined" className="btn-outline" onClick={() => {}} />
        </div>
      </Sample>

      <Sample name="LoadingState inline" note="One part of a screen waiting: the header, tabs and footer around it stay put.">
        <LoadingState inline message="Drawing the table…" />
      </Sample>

      <Feedback />
    </PackageSection>
  )
}

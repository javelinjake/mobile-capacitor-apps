import type { ReactNode } from 'react'
import {
  AppBar,
  BottomActions,
  BottomTabBar,
  ListGroup,
  ListItem,
  OfflineBanner,
  PullToRefresh,
  RankList,
  RankRow,
  RowAction,
  SafeAreaView,
  ScreenContent,
  ScreenFooter,
  SegmentedControl,
  StackTransition,
} from '@ld/mobile-ui'
import { Countdown, IconButton, StepPips, useToast } from '@ld/ui'
import { useState } from 'react'
import { PackageSection, Sample } from '@/components/Showcase'
import { TWENTY } from '@/sample-data'

const TABS = [
  { to: '/', label: 'Today' },
  { to: '/leagues', label: 'Leagues', badge: 2 },
  { to: '/profile', label: 'Profile' },
]

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'all', label: 'All-time' },
]

function Frame({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden border-2 border-base-300">{children}</div>
}

export function MobileSection() {
  const toast = useToast()
  const [deadline] = useState(() => Date.now() + 5 * 3600 * 1000)
  const [period, setPeriod] = useState('today')
  const [blockPeriod, setBlockPeriod] = useState('today')

  return (
    <PackageSection id="mobile-ui" title="@ld/mobile-ui">
      <Sample name="AppBar" note="default (unchanged), default with sub, banner (title as a slanted primary bar), and Back with Home (onHome) for a screen a few steps deep.">
        <Frame>
          <AppBar title="Settings" onBack={() => toast.push('Back')} />
        </Frame>
        <Frame>
          <AppBar title="The Lads" sub="3 of 4 played" end={<button type="button" className="btn btn-ghost btn-sm">Edit</button>} />
        </Frame>
        <Frame>
          <AppBar
            variant="banner"
            title="Undisclosed Fee"
            sub="Window shuts"
            end={<Countdown to={deadline} className="ld-display text-2xl text-primary" />}
          />
        </Frame>
        <Frame>
          <AppBar variant="banner" title="Full time" sub="Undisclosed Fee" onBack={() => toast.push('Back')} />
        </Frame>
        <Frame>
          <AppBar variant="banner" title="Members" onBack={() => toast.push('Back')} onHome={() => toast.push('Home')} />
        </Frame>
        <Frame>
          <AppBar title="Note" onBack={() => toast.push('Back')} onHome={() => toast.push('Home')} />
        </Frame>
      </Sample>

      <Sample name="BottomTabBar" note="default (2px bar) and bold (4px marker via --ld-tab-marker, primary caps label). A label stays on one line: the bold type steps down on a narrow phone, so four tabs fit at 320px.">
        <Frame>
          <BottomTabBar items={TABS} />
        </Frame>
        <Frame>
          <BottomTabBar items={TABS} variant="bold" />
        </Frame>
        <Frame>
          <div className="w-80">
            <BottomTabBar items={[...TABS.slice(0, 2), { to: '/playground/past', label: 'Past days' }, ...TABS.slice(2, 3)]} variant="bold" />
          </div>
        </Frame>
      </Sample>

      <Sample name="SegmentedControl" note="A radio group drawn as segments: it sets a value and owns no tab panels. Arrow keys, Home and End move and select; one tab stop.">
        <SegmentedControl label="Period" options={PERIODS} value={period} onChange={setPeriod} />
        <SegmentedControl label="Table period" variant="blocks" options={PERIODS} value={blockPeriod} onChange={setBlockPeriod} />
      </Sample>

      <Sample name="ListGroup / ListItem" note="title and subtitle accept nodes; leading slot.">
        <ListGroup label="Your leagues today">
          <ListItem
            title={<span className="ld-display text-2xl">The Lads</span>}
            subtitle="2 of 4 played"
            onClick={() => toast.push('Open The Lads')}
            end={<StepPips shape="square" label="2 of 4 played" states={['done', 'done', 'todo', 'todo']} />}
          />
          <ListItem
            leading={<span className="avatar avatar-placeholder"><span className="w-10 bg-primary text-primary-content">W</span></span>}
            title="Work five-a-side"
            subtitle="0 of 6 played"
            to="/leagues"
          />
          <ListItem title="Plain row" end={<span className="text-sm opacity-70">Value</span>} />
        </ListGroup>
      </Sample>

      <Sample name="RankList / RankRow" note="leader (neutral, slanted), self (primary edge), pending (dashed, with an action).">
        <div className="flex justify-between px-1">
          <span className="ld-label text-sm text-base-content/70">Lowest spend wins</span>
          <span className="ld-label text-sm text-base-content/70">Spend</span>
        </div>
        <RankList label="The Lads, today">
          <RankRow rank={1} title="Rich" subtitle="Leads the day" value="£93M" emphasis="leader" delay={100} />
          <RankRow rank={2} title="Jake" subtitle="You" value="£107M" emphasis="self" delay={200} />
          <RankRow rank={3} title="Tom" subtitle="2 panic buys" value="£190M" delay={300} />
          <RankRow
            rank={null}
            title="Adam"
            subtitle="Yet to play"
            emphasis="pending"
            delay={400}
            action={<button type="button" className="btn btn-error ld-display min-h-11" onClick={() => toast.push('Nudged Adam')}>Nudge</button>}
          />
        </RankList>
      </Sample>

      <Sample name="RankRow compact, a league of twenty" note="Shorter rows in smaller type; each row a button (onSelect).">
        <RankList label="A league of twenty, today">
          {TWENTY.map((mate, index) => (
            <RankRow key={mate.id} compact rank={index + 1} title={mate.label} value={`£${60 + index * 7}M`} emphasis={index === 0 ? 'leader' : mate.label === 'You' ? 'self' : 'none'} onSelect={() => toast.push(mate.label)} selectLabel={`${mate.label}'s day`} />
          ))}
        </RankList>
      </Sample>

      <Sample name="OfflineBanner / RowAction / PullToRefresh" note="RowAction has no swipe: its button always shows. PullToRefresh: press Tab to reach its Refresh button, hidden until it has focus.">
        <OfflineBanner offline pendingCount={2} />
        <RowAction actionLabel="Delete" actionName="Delete the sample row" onAction={() => toast.push('Deleted')}>
          <div className="bg-base-200 px-4 py-3">A row with an action</div>
        </RowAction>
        <PullToRefresh onRefresh={() => toast.push('Refreshed')}>
          <div className="bg-base-200 px-4 py-3 text-sm">Pull down here on a touch screen</div>
        </PullToRefresh>
      </Sample>

      <Sample name="SafeAreaView / ScreenContent / BottomActions / StackTransition" note="The page frame pieces, in a short box.">
        <Frame>
          <SafeAreaView className="flex h-56 flex-col bg-base-200">
            <StackTransition>
              <ScreenContent>
                {Array.from({ length: 8 }, (_, index) => (
                  <p key={index} className="py-1">
                    Scrolling line
                    {index + 1}
                  </p>
                ))}
                <BottomActions>
                  <button type="button" className="btn btn-primary">Play now</button>
                </BottomActions>
              </ScreenContent>
            </StackTransition>
          </SafeAreaView>
        </Frame>
      </Sample>

      <Sample name="MobileShell keepPlace / TAB_LINK_STATE" note="With keepPlace, Back and the tab bar open a screen where it was left; any other link opens it at the top. A tab bar of your own passes TAB_LINK_STATE as its links' state. Tapping the open tab goes to the top." />

      <Sample name="ScreenFooter" note="The screen's actions under the scroll, never in it: a long table scrolls above them and nothing passes behind.">
        <Frame>
          <SafeAreaView className="flex h-56 flex-col bg-base-200">
            <ScreenContent>
              {TWENTY.map(mate => <p key={mate.id} className="py-1">{mate.label}</p>)}
            </ScreenContent>
            <ScreenFooter>
              <button type="button" className="btn btn-primary flex-1">Today's answers</button>
              <button type="button" className="btn btn-neutral flex-1">Invite a mate</button>
              <IconButton icon="settings" label="League settings" className="btn-outline" onClick={() => toast.push('League settings')} />
            </ScreenFooter>
          </SafeAreaView>
        </Frame>
      </Sample>
    </PackageSection>
  )
}

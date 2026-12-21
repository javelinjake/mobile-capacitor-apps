import type { Topic } from '@ld/undisclosed-fee-core'
import { ScreenContent } from '@ld/mobile-ui'
import { ErrorState, LoadingState, Meter, Stagger, StatTile } from '@ld/ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { Link } from 'react-router'
import { WindowHeader } from '@/components/game/WindowHeader'
import { useProfile } from '@/hooks/use-game'
import { formatError } from '@/utils/format-error'

const TOPIC_NAMES: Record<Topic, string> = {
  'premier-league': 'Premier League',
  '90s-football': '90s football',
  'world-cups': 'World Cups',
  'european-nights': 'European nights',
  'england': 'England',
  'managers': 'Managers',
  'cult-heroes': 'Cult heroes',
}

/** The player's stats: average and best day, free transfers, and their form by topic. */
export function ProfileScreen() {
  const { data: profile, error, isPending } = useProfile()
  if (isPending)
    return <LoadingState message="Checking the books…" />
  if (!profile)
    return <ScreenContent><ErrorState title="Could not load your profile" body={formatError(error)} /></ScreenContent>

  const worst = Math.max(50, ...profile.topics.map(t => t.averageFee))
  return (
    <>
      <WindowHeader title={profile.name ?? 'Your profile'} home={false} />
      <ScreenContent>
        <div className="flex flex-col gap-6">
          <Stagger className="grid grid-cols-2 gap-2">
            <StatTile label="Average day" value={profile.averageSpend === null ? '–' : formatFee(profile.averageSpend)} />
            <StatTile label="Best day" value={profile.bestDay === null ? '–' : formatFee(profile.bestDay)} />
            <StatTile label="Free transfers" value={profile.freeTransfers} />
            <StatTile label="Days played" value={profile.daysPlayed} />
          </Stagger>
          <section className="flex flex-col gap-3">
            <h2 className="ld-label text-sm text-base-content/70">Your form by topic</h2>
            {profile.topics.length === 0
              ? <p className="text-lg">Play a few days and your strong and weak topics show here.</p>
              : (
                  <Stagger className="flex flex-col gap-3">
                    {profile.topics.map(topic => (
                      <Meter key={topic.topic} label={TOPIC_NAMES[topic.topic]} valueText={`${formatFee(topic.averageFee)} a question`} value={topic.averageFee} max={worst} />
                    ))}
                  </Stagger>
                )}
            <p className="text-base text-base-content/70">Shorter bar, cheaper answers.</p>
          </section>
          <Link to="/settings" className="btn btn-outline ld-display min-h-12 text-xl">Settings</Link>
        </div>
      </ScreenContent>
    </>
  )
}

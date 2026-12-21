import { Stagger } from '@ld/ui'
import { Link } from 'react-router'
import { Logo } from '@/components/brand/Logo'

/** First launch: the pitch, and into today's five, which opens on the how-to-play cards. No sign-up. */
export function Welcome() {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-4" style={{ paddingTop: 'calc(var(--safe-top) + 1.5rem)' }}>
      <p className="ld-label px-5 text-sm text-base-content/70">The daily football quiz where cheap wins</p>
      <h1 className="mt-4 px-5">
        <Logo />
      </h1>
      <Stagger className="flex flex-col gap-4 px-5 pt-7" start={350}>
        <p className="text-2xl font-semibold leading-tight">Five football questions a day. Any right answer counts. The obvious one costs £40m. The one nobody thinks of is a free transfer.</p>
        <p className="text-2xl font-semibold leading-tight text-primary">Lowest spend wins.</p>
      </Stagger>
      <div className="flex-1" />
      <div className="flex flex-col gap-2 px-5 pt-6">
        <Link to="/play" className="btn btn-primary ld-display min-h-14 text-2xl">Play today's five</Link>
        <Link to="/past" className="btn btn-outline ld-display min-h-12 text-xl">Try a past day first</Link>
        <Link to="/join" className="btn btn-ghost ld-label min-h-11 text-lg">I have an invite link</Link>
      </div>
    </main>
  )
}

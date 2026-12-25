import { useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { Kitchen } from '@/components/Kitchen'
import { COLUMN, Screen } from '@/components/Screen'
import { ORPHAN } from '@/lib/places'

/** Nobody in the jar yet. Everybody starts with a piece of somebody else’s. */
export function StartScreen() {
  const navigate = useNavigate()
  return (
    <Screen>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Kitchen className="min-h-[18rem] flex-1">
          <header className="shrink-0 px-5 pt-[calc(var(--safe-top)+2.5rem)] text-center short:pt-[calc(var(--safe-top)+1.25rem)]">
            <h1 className="text-[3.25rem] leading-none tracking-[-0.03em] text-jam short:text-[2.75rem]">mother dough</h1>
            <p className="mt-2 text-xl font-extrabold short:text-lg">Grow it. Name it. Give it away.</p>
          </header>
          <div className={`flex min-h-0 flex-1 items-end justify-center pt-8 ${COLUMN}`}>
            <Jar look="green" level={0.7} mood="rising" isLively className="h-[60%] max-h-40" />
            <Jar look="red" level={2} mood="doubled" isLively className="h-full max-h-68" />
            <Jar look="mustard" level={0.25} mood="justFed" isLively className="h-[60%] max-h-40" />
          </div>
        </Kitchen>
        <section className={`flex shrink-0 flex-col px-6 pt-7 ${COLUMN}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
          <h2 className="text-[2rem] short:text-2xl">Everybody starts with a piece of somebody else’s</h2>
          <p className="mb-6 mt-2.5 text-lg short:mb-4">Been sent one? Open the link on this phone and he’s yours. If not, there’s always somebody on the shelf who needs a home.</p>
          <button type="button" className="btn btn-primary btn-main" onClick={() => void navigate(ORPHAN)}>Adopt an orphan</button>
        </section>
      </main>
    </Screen>
  )
}

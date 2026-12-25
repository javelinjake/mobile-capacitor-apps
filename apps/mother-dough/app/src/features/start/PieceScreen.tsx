import type { Piece } from '@ld/mother-dough-core'
import type { ReactNode } from 'react'
import { beenGoingSince, founderById, nameProblem, sayNameProblem, tidyName } from '@ld/mother-dough-core'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { Kitchen } from '@/components/Kitchen'
import { NameField } from '@/components/NameField'
import { COLUMN, Screen } from '@/components/Screen'
import { sayRefusal } from '@/lib/family/refusals'
import { useTakeHome } from '@/lib/family/use-family'
import { haptics } from '@/lib/haptics'
import { HOME, ORPHAN } from '@/lib/places'
import { playSound } from '@/lib/sounds/sounds'
import { GetTheApp } from './GetTheApp'

/** A jar on the shelf with something said over it, for everything that can be behind a link. */
export function OnTheShelf({ label = '?', card, children }: { label?: string, card: ReactNode, children: ReactNode }) {
  return (
    <Screen>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Kitchen className="shrink-0 grow">
          <div className={`shrink-0 px-6 ${COLUMN}`} style={{ paddingTop: 'calc(var(--safe-top) + 1.75rem)' }}>
            <div className="min-h-24 rounded-[1.25rem] bg-base-100 px-[1.125rem] py-3">{card}</div>
          </div>
          <div className="relative mt-3 min-h-40 flex-1"><Jar look="blue" level={0.4} mood="justFed" name={label} isLively className="absolute inset-x-0 bottom-0 mx-auto h-full max-h-80" /></div>
        </Kitchen>
        <section className={`flex shrink-0 flex-col px-6 pt-7 short:pt-4 ${COLUMN}`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>{children}</section>
      </main>
    </Screen>
  )
}

/** Naming the one you were given. Also how orphans arrive. */
export function PieceScreen({ piece, from }: { piece: Piece, from: 'friend' | 'shelf' }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  /** Nothing is wrong with a name until somebody has tried to use it. */
  const [hasTried, setTried] = useState(false)
  const takeHome = useTakeHome()
  const problem = nameProblem(name)
  const wrong = hasTried && problem ? sayNameProblem(problem) : takeHome.error ? sayRefusal(takeHome.error) : null

  function takeHim() {
    setTried(true)
    if (problem)
      return
    takeHome.mutate({ ref: piece.ref, name, from }, {
      onSuccess: () => {
        playSound('glug')
        haptics.buzz('success')
        void navigate(HOME, { replace: true })
      },
    })
  }

  return (
    <OnTheShelf
      label={tidyName(name) || '?'}
      card={(
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[1.1875rem] font-extrabold leading-snug">{sayWhose(piece.from.name, from)}</p>
            <p className="mt-1 text-[1.0625rem] leading-snug">{beenGoingSince(piece.founder, piece.generation)}</p>
            <p className="mt-1 text-[0.9375rem] leading-snug">{`We made ${founderById(piece.founder).owner} up. Everybody since is real.`}</p>
          </div>
          {/* The jar he came out of, in whatever it wears. */}
          <Jar look={piece.from.look} level={0.8} mood="rising" className="h-20 w-15 shrink-0" />
        </div>
      )}
    >
      <form
        className="flex flex-col"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          takeHim()
        }}
      >
        <h1 className="text-[2rem] short:text-2xl">What’s it called?</h1>
        <div className="mt-3.5">
          <NameField
            name={name}
            wrong={wrong}
            hint="Your friends will see this, and so will anyone further down the family."
            onChange={(typed) => {
              takeHome.reset()
              setName(typed)
            }}
            onTooLong={() => setTried(true)}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-main mt-4" disabled={takeHome.isPending}>{takeHome.isPending ? 'Fetching him' : 'Take him home'}</button>
      </form>
      {from === 'friend'
        ? <GetTheApp />
        : <button type="button" className="btn btn-words mt-1" onClick={() => void navigate(HOME)}>Not just now</button>}
    </OnTheShelf>
  )
}

function sayWhose(name: string | null, from: 'friend' | 'shelf'): string {
  if (from === 'friend')
    return name ? `Somebody’s sent you a piece of ${name}` : 'Somebody’s sent you a piece of theirs'
  return name ? `A piece of ${name} needs a home` : 'He was left on the shelf, and he needs a home'
}

/** For somebody whose link has nothing behind it any more. */
export function AdoptInstead() {
  const navigate = useNavigate()
  return <button type="button" className="btn btn-primary btn-main mt-6" onClick={() => void navigate(ORPHAN, { replace: true })}>Adopt an orphan</button>
}

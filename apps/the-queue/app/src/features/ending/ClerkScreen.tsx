import { ENDING } from '@ld/the-queue-core'
import { useState } from 'react'
import { Screen } from '@/components/Screen'
import { game } from '@/lib/game/game'
import { Clerk } from './Clerk'
import { Heading } from './Heading'

/** What was it you wanted? It's kept as they type, on this phone and nowhere else. */
export function ClerkScreen() {
  const [draft, setDraft] = useState(() => game.getView().save.draft)
  return (
    <Screen>
      <main className="flex min-h-0 flex-1 flex-col">
        <Clerk />
        <form
          className="relative z-10 -mt-11.5 flex shrink-0 flex-col px-5 pb-[max(1rem,5.6dvh)]"
          onSubmit={(event) => {
            event.preventDefault()
            game.tellTheClerk()
          }}
        >
          <Heading className="-mx-[5px] rounded-field border-[5px] border-ink bg-white px-4.5 pb-4 pt-4 text-[1.6875rem] font-black leading-[1.12] tracking-[-0.03em]">“Sorry about the wait. What was it you wanted?”</Heading>
          <label htmlFor="want" className="pb-2 pt-[max(1rem,5.6dvh)] text-[1.0625rem] font-bold">Tell her</label>
          <input
            id="want"
            value={draft}
            maxLength={ENDING.mostLetters}
            placeholder="Take your time"
            autoComplete="off"
            enterKeyHint="done"
            className="min-h-16.5 w-full rounded-field border-[5px] border-ink bg-white px-4 pt-1 text-[1.3125rem] font-bold placeholder:text-ink/60"
            onChange={(event) => {
              setDraft(event.target.value)
              game.setDraft(event.target.value)
            }}
            onKeyDown={(event) => {
              // Done on the keyboard puts it away. Only the button hands it over, because she doesn't ask twice.
              if (event.key !== 'Enter')
                return
              event.preventDefault()
              event.currentTarget.blur()
            }}
          />
          <button type="submit" className="btn btn-primary btn-main mt-5 w-full">That, please</button>
          <p className="pt-5.5 text-center text-[1.0625rem] font-semibold leading-[1.35]">There’s nobody else in the room</p>
        </form>
      </main>
    </Screen>
  )
}

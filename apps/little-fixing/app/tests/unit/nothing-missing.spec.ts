import type { Part, Village } from '@ld/little-fixing-core'
import type { AppFiles } from '@ld/little-fixing-core/check'
import { findQuest, village } from '@ld/little-fixing-core'
import { checkTheApp } from '@ld/little-fixing-core/check'
import { describe, expect, it } from 'vitest'

/** What `pnpm check` says is still to draw or to sound, whenever something is added to the rules before it is added here. */

const read = import.meta.glob<string>(['/src/features/**/*.{ts,tsx}', '/src/world/**/*.ts', '/src/lib/sound/**/*.ts'], { query: '?raw', import: 'default', eager: true })
const files: AppFiles = Object.fromEntries(Object.entries(read).map(([path, words]) => [path.replace('/src/', ''), words]))

/** The same app with something taken out of one file. */
const without = (path: string, ...gone: string[]): AppFiles => ({ ...files, [path]: gone.reduce((words, one) => words.replaceAll(one, ''), files[path]!) })

/** The village with a side quest nobody has drawn: a hat stand in the post office, and a hook to make for it. */
function withANewQuest(): Village {
  const steps = findQuest(village, 'icy-steps')!
  const hook: Part = { ...village.extras.find(({ id }) => id === 'step-grips')!, id: 'hat-hook', name: 'Hat hook', sizes: [{ name: 'hat', mm: 60 }] }
  const quest = { ...steps, id: 'hat-stand', things: [{ ...steps.things[0]!, id: 'a-hat-stand', room: 'post-office', part: 'hat-hook' }] }
  return { ...village, extras: [...village.extras, hook], quests: { ...village.quests, list: [...village.quests.list, quest] } }
}

describe('what the app still has to draw', () => {
  it('is nothing at all', () => {
    // 1. Set up: every file the pictures and the sounds are in

    // 2. Do one thing: look in them for everything there is in the rules
    const missing = checkTheApp(files)

    // 3. Check: all of it is there. If this fails, each line says what to draw and which file it goes in
    expect(missing).toEqual([])
  })

  it('is listed in plain words for a side quest that only has its rules', () => {
    // 1. Set up: a side quest that has just been written, and not one picture of it
    const changed = withANewQuest()

    // 2. Do one thing: look for it in the app
    const missing = checkTheApp(files, changed)

    // 3. Check: the icon, what the callipers close on, and the thing on its map, each with where it goes
    expect(missing).toEqual([
      '“hat-hook” has no icon: that goes in app/src/world/art/icons/, twelve letters by twelve',
      'Hat hook: nobody has drawn its “hat”, which goes in app/src/features/measuring/things.ts as \'hat-hook hat\'',
      'hat-stand: “a-hat-stand” is not drawn in post-office: that goes in app/src/world/places/quests.ts',
    ])
  })

  it('has a side quest in it that looks the same whichever answer you gave', () => {
    // 1. Set up: the harbour steps with waves on them, and nothing for the fish
    const changed = without('world/places/quests.ts', 'fish: () => paintSteps(\'fish\')')

    // 2. Do one thing: look for both answers
    const missing = checkTheApp(changed)

    // 3. Check: it says which answer you would never see
    expect(missing).toEqual(['The icy steps: looks no different for the answer “fish” in app/src/world/places/quests.ts'])
  })

  it('has anything in it that there is no icon of, whatever sort of thing it is', () => {
    // 1. Set up: the icons without one of the things you have a drawing of
    const { id } = village.designs[0]!
    const changed = Object.fromEntries(Object.entries(files).map(([path, words]) => [path, path.startsWith('world/art/icons/') ? words.replaceAll(id, 'something-else') : words]))

    // 2. Do one thing: look for an icon of everything
    const missing = checkTheApp(changed)

    // 3. Check: just that one
    expect(missing).toEqual([`“${id}” has no icon: that goes in app/src/world/art/icons/, twelve letters by twelve`])
  })
})

import type { RattleWords } from './types'

/** Something in a room is rattling. What it is changes, so what was wrong has to be true of any of them. */
export const rattles: Record<string, RattleWords> = {
  'rattle-post': {
    hint: 'Something’s rattling at Pat’s',
    did: 'stopped the rattle at the post office',
    names: ['the clock', 'the pigeonholes', 'the parcels', 'the kettle', 'the sacks', 'the postcards'],
    mended: '“Three days of that,” says Pat. “I’d started humming along.” It’s so quiet now that you can hear the stamps.',
  },
  'rattle-cafe': {
    hint: 'Something’s buzzing in the café',
    did: 'stopped the buzz in the café',
    names: ['the cakes', 'the board', 'the tea table', 'the plant', 'the umbrellas', 'the window seat'],
    mended: 'Sunita stands with her head on one side. Nothing. “I’d thought it was me,” she says.',
  },
  'rattle-cottage': {
    hint: 'Something’s ticking at Len’s, and it’s not the clock',
    did: 'stopped the ticking at Len’s',
    names: ['the fireplace', 'the wall', 'the lamp', 'the jigsaw', 'the timetables', 'the fern'],
    mended: '“I’d been getting up in time with it,” says Len. The cat sits down for the first time in days.',
  },
  'rattle-chandlery': {
    hint: 'Something’s squeaking at Dov’s',
    did: 'stopped the squeak at Dov’s',
    names: ['the rope', 'the oilskins', 'the boots', 'the sheet', 'the glass case'],
    mended: '“Told you it wasn’t the stoat,” says Dov. Nobody had said it was the stoat.',
  },
  'rattle-arcade': {
    hint: 'Something’s humming in the arcade',
    did: 'stopped the hum in the arcade',
    names: ['the gull game', 'the tram game', 'the one that’s out of order', 'the lucky dip', 'Madame Zena', 'the notice'],
    mended: 'Mr Cole listens to nothing at all, with his eyes shut. “I’d forgotten that one,” he says. “It’s lovely.”',
  },
  'rattle-dome': {
    hint: 'Something’s shaking up in the dome',
    did: 'stopped the shaking in the dome',
    names: ['the telescope', 'the cups', 'the pan', 'the clocks', 'the armchair', 'the bed'],
    mended: 'Ida looks through the telescope. “Saturn’s stopped wobbling,” she says. “I was about to write to somebody.”',
  },
  'rattle-flats': {
    hint: 'Something’s knocking in the flats',
    did: 'stopped the knocking in the flats',
    names: ['the toaster', 'the doorbell', 'the suitcase', 'the bucket', 'the alarm clocks', 'the bicycles'],
    mended: 'Everybody comes out on the landing to hear it not knocking. Somebody’s brought toast.',
  },
  'rattle-works': {
    hint: 'Something’s clanking at the works',
    did: 'stopped the clank at the works',
    names: ['the drawing board', 'the lockers', 'the coat hooks', 'the press', 'the crates', 'the dominoes'],
    mended: 'Tomasz listens to all of the works, one end to the other. He nods. From Tomasz, that’s a brass band.',
  },
}

/** What you hear at something that is not it, by how near it is: right beside it, a bit nearer, and nowhere near. Two of each, in turn. */
export const HEARD = {
  close: ['It’s very loud here. You can feel it in your teeth. It’s just', 'Ooh. Loud, and right beside this. It’s just'],
  nearer: ['Louder here. It’s', 'You can hear it well enough from here. It’s'],
  far: ['You can only just hear it. It’s a good way', 'Hardly a sound. It’s a good way'],
} as const
/** Which way it is coming from, after any of those. */
export const FROM_WHERE = { left: 'to the left', right: 'to the right', up: 'up from here', down: 'down from here' } as const
export const itSounds = (how: keyof typeof HEARD, from: keyof typeof FROM_WHERE, turn: number): string => `${HEARD[how][turn % 2]!} ${FROM_WHERE[from]}.`
/** All there is to hear, for the checks. */
export const everySound = (): string[] => (['close', 'nearer', 'far'] as const).flatMap(how => (['left', 'right', 'up', 'down'] as const).flatMap(from => HEARD[how].map((_, turn) => itSounds(how, from, turn))))
export const listenTo = (name: string): string => `Listen to ${name}`
export const itIs = (name: string): string => `It’s ${name}. You slip in a scrap of TPU, off the end of a spool, and it stops.`

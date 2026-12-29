import type { Deed, Remark } from '../../games/longest-night'
import type { Save, Village, Who } from '../../rules/types'
import type { Line } from '../types'
import type { ToYou } from './longest-night-people'
import type { BigDayWords } from './types'
import { deedsFor, NEIGHBOURS, thisYears } from '../../games/longest-night'
import { everyPart } from '../../rules/items'
import { village } from '../../rules/village'
import { partWords } from '../parts'
import { tell, voice } from '../say'
import { ends } from './longest-night-ends'
import { arthur, cole, dov, fitz, ida, ines, joyce, kit, olwen, tomasz } from './longest-night-more'
import { bex as bexKnows, dev, lall, len, mags, marta, noor, pat, sunita, wren as wrenKnows } from './longest-night-people'
import { after, before, during, missed, nextDay } from './longest-night-says'

const bex = voice('Bex')
const wren = voice('Wren')
const idaSays = voice('Ida')

/** What each of them could say to you, about you. */
export const theirs: Partial<Record<Who, ToYou>> = {
  'Bex': bexKnows,
  'Len': len,
  'Pat': pat,
  'Wren': wrenKnows,
  'Marta': marta,
  'Dev': dev,
  'Mrs Lall': lall,
  'Sunita': sunita,
  'Noor': noor,
  'Mags': mags,
  'Dov': dov,
  'Kit': kit,
  'Fitz': fitz,
  'Joyce': joyce,
  'Arthur': arthur,
  'Tomasz': tomasz,
  'Ines': ines,
  'Olwen': olwen,
  'Mr Cole': cole,
  'Ida': ida,
}

/** Anybody from down the line only comes once you have put all of their village right, so they have the one thing to say. */
const visitors: Partial<Record<Who, readonly [string, string]>> = {
  Hilda: ['You gave me back my eleven cups, and then you gave me the quiet to hear them in. I’ve brought you one.', 'I whispered to you, when you came in. You heard. I could do it all day. I might.'],
  Cyril: ['Forty years I wound that clock. You’re the reason I know what it was saying. It was saying the time.', 'It strikes, and I look up, and I think of you. That’s twelve times at noon. I hope you can feel it.'],
  Bea: ['You mended my drumsticks and you didn’t even ask me to stop. Nobody’s ever not asked me to stop.', 'I made you a beat. It goes: dum. Dum. Dum. It’s the same as the clock, but it’s for you.'],
  Osk: ['It was eleven yards, and it took us since 1998. You did it with two clips and a flag. I can’t get over it.', 'I count you, now. Twelve frogs, one goose, and you. I do it every morning. You’re always there.'],
  Perpetua: ['You got my wheel to say good morning. Then you got Osk to. I don’t know which was more stuck.', 'I think of you when I open the sluice. It’s only a handle. It’s the best handle I’ve ever had hold of.'],
  Jory: ['You never finish my sentences for me. Everybody does. You just stand there and wait until I’ve, er. Got there.', 'I wove you a word. It took me a week. It says “thank”. I ran out of, er. Room. But it’s all in there.'],
  Stan: ['You put us on the same side. I’d waved at Dot for years. It turns out you can just talk.', 'Dot says thank you. Dot’s too nervous to say it. So that’s from Dot.'],
  Dot: ['Stan says thank you. Stan’s shy. I’d say it myself, only it’s Stan who wants to.', 'I’d only ever seen Stan from the other end. Stan’s got a very nice ear. I’d never have known.'],
  Morwenna: ['You made me a strap, and I’ve not fallen over since. I miss it a bit. I don’t miss it much.', 'I tell everybody who gets in: that’s all printed, that gear. They hold on tighter. Then they look at it.'],
}

/** What they would say about something, or null when it is nothing to do with them. */
function about(deed: Deed, { chose, mended, neat, present }: ToYou): string | null {
  switch (deed.did) {
    case 'chose': return chose[deed.quest]?.[deed.answer] ?? null
    case 'mended': return mended[deed.part] ?? null
    case 'neat': return neat(partWords[deed.part]!.carry)
    case 'present': return present
  }
}

/** What something you did is called, for remembering that they have said it. */
const nameOf = (deed: Deed) => [deed.did, 'quest' in deed ? deed.quest : 'part' in deed ? deed.part : ''].join(' ').trim()
/** True of anybody, so there is nothing to call it but which one it is. */
const ofAnybody = (lines: readonly string[]): Remark[] => lines.map((words, index) => ({ about: `kind ${index}`, words }))

/** The one thing somebody has to say to you this year. */
function theirRemark(village: Village, save: Save, who: Who): Remark | null {
  const visitor = visitors[who]
  if (visitor)
    return thisYears(save, who, [], ofAnybody(visitor))
  const knows = theirs[who]
  if (!knows)
    return null
  const deeds = deedsFor(village, save, who).flatMap((deed): Remark[] => {
    const words = about(deed, knows)
    return words ? [{ about: nameOf(deed), words }] : []
  })
  return thisYears(save, who, deeds, ofAnybody(knows.kind))
}
export const saysToYou = (village: Village, save: Save, who: Who): string | null => theirRemark(village, save, who)?.words ?? null

/** Every one of them, for `check`: what they say about something neat, once for each thing of theirs that there is and that has its words. What came in a letter is nobody’s here. */
function everythingFrom(who: Who): Line[] {
  const { chose, mended, neat, present, kind } = theirs[who]!
  const things = everyPart(village).filter(part => part.who === who && !part.pieces && part.set !== 'away').flatMap(({ id }) => partWords[id] ? [neat(partWords[id].carry)] : [])
  return [...Object.values(chose).flatMap(answers => Object.values(answers)), ...Object.values(mended), ...things, present, ...kind].map(voice(who))
}

/** December. There is nothing to win and nothing to get right. You go round, and everybody tells you something. */
export const longestNight: BigDayWords = {
  news: {
    Bex: [
      'It’s the Longest Night on Saturday, love, from four. We put lamps on the big tree, and then we all go round.',
      'It wants something on the top. You could print it a star. Last year’s was cardboard. It ended up as soup.',
    ],
    Len: [
      'Longest Night’s on Saturday, on the high street, from four. You just walk about. I’m good at it.',
      'Tree could do with a star, if you’re printing. I’m not going up there. I’m only saying where it’d go.',
    ],
    Sunita: [
      'Saturday from four, love, by the big tree: the Longest Night. Everybody brings something. It’s always soup.',
      'There’s nothing for the top of the tree. You could print a star. I did offer them a bun.',
    ],
    Pat: [
      'It’s the Longest Night on Saturday, four o’clock, by the big tree. After that it only gets lighter.',
      'The star for the tree hasn’t come. I’d know. You could print one, and save me looking at the van.',
    ],
    Wren: [
      'Saturday’s the LONGEST NIGHT! It starts at four! I’m allowed up for all of it! There isn’t a longer one!',
      'And the tree hasn’t got a star! You could print one! I’d do it, but I’m not allowed up the ladder. Again.',
    ],
  },
  morning: 'It’s the Longest Night. It starts at four, by the big tree, and there’s nothing you have to do at all.',
  starts: 'See to the lamps',
  next: 'It’s the Longest Night, by the big tree',
  asks: [
    bex('Here we are. Twenty lamps, and everybody’s got one, with a label on. They’re not lit yet. You do that.'),
    bex('You go round. Everybody’s got one thing to say to you, and when they’ve said it, theirs comes on.'),
  ],
  brought: [tell('But first there’s the top. You take out the star you printed. Somebody’s already holding the ladder.')],
  lent: [
    wren('It needs something on top first! There’s the LOBSTER! It’s Dov’s! It’s got points, so it’s nearly a star!'),
    tell('It’s a plastic lobster, very red. There’s a label on one claw. It says “ON LOAN. I’ll know. Dov.”'),
  ],
  things: {
    tree: {
      label: 'Look at the lamps',
      before: 'Twenty jam jars, with a candle in each and a name on a luggage label. Bex has done them all by hand.',
      after: 'All of them are lit. Somebody’s hung up one more, low down, with a label that says “Cat”.',
    },
  },
  ends,
  left: [bex('Off you go, love. It’ll all still be on when you come back round.')],
  before,
  during,
  after,
  nextDay,
  missed,
  prints: {
    'tree-star': { carry: 'the star', about: 'It’s for the top of the big tree, on the Longest Night, and you’re the one who puts it there.' },
  },
  toYou: {
    says: saysToYou,
    about: (village, save, who) => theirRemark(village, save, who)?.about,
    next: 'Go round, and see who else is out',
  },
  also: {
    ...Object.fromEntries(NEIGHBOURS.map(who => [who, everythingFrom(who)])),
    visitors: Object.entries(visitors).flatMap(([who, says]) => says.map(voice(who as Who))),
    star: [tell('It goes on with a click. Everybody looks up. Somebody says “ooh”, and makes out that it was a cough.')],
    lobster: [tell('Up it goes. From a long way off, it’s a star. From here it’s a lobster, waving at the post office.')],
    lit: [
      tell('You all go up the hill together. It takes ages. Len stops to look at every single lamp.'),
      idaSays('Don’t look round yet. All right. Now.'),
      idaSays('It’s quicker than I remember. I thought it’d be slower. It always was, when you were waiting for it.'),
    ],
    under: [
      tell('Everybody squeezes in under the tree. There’s soup going round, and nobody’s sure whose it is.'),
      bex('Shh. Listen. No, there’s nothing. I just wanted to hear all of you not saying anything.'),
    ],
  },
}

import type { FrontId } from '../rules/at-the-front'

/**
 * What whoever minds the stall has heard about who is out tonight, two ways, and what is said when you have the right thing
 * at the front. Both ways say what it has to be like, and that much can be read off each thing on the list. `wrong` says so
 * again when it was something else, before what would have done.
 */
export const frontWords: Record<FrontId, { heard: readonly [string, string], right: string, wrong: string }> = {
  'wedding': {
    heard: ['There’s a wedding this week, and nobody’s got them anything. They’ll be after something in a fancy finish.', 'Somebody’s getting married, and everybody’s left it until now. A fancy finish would hide that.'],
    right: 'Oh, that’s got a shine on it. Nobody’ll know I got it tonight. You won’t say, will you?',
    wrong: 'It was for the wedding, so it wanted a fancy finish.',
  },
  'birthdays': {
    heard: ['Three birthdays this week, and they’ve all got everything. It wants to be one you drew yourself.', 'Somebody’s saying that shops are all the same. Show them something out of your own head.'],
    right: 'I’ve never seen one of those. Has anybody? No? Then that’s the one.',
    wrong: 'They were after something that you’d drawn yourself.',
  },
  'no-change': {
    heard: ['It’s the day before payday, and they’re all counting their pockets. The cheapest thing you’ve got, I’d say.', 'There’s a lot of them out with their pocket money. Lead with the littlest price, and don’t frighten them.'],
    right: 'I’ve got that! I’ve actually got that. Hang on, some of it’s in my shoe.',
    wrong: 'They only had enough for the cheapest thing here.',
  },
  'raffle': {
    heard: ['Somebody’s had a win on the raffle. They want the dearest thing here, so that they can tell everybody.', 'There’s somebody out with their first wages. It’s for their mum, so it’s to be the dearest thing here.'],
    right: 'Is that the best one? That’s the one, then. No, I don’t want to know. Oh. Well, I know now.',
    wrong: 'They’d set their heart on the dearest thing here.',
  },
  'old-times': {
    heard: ['They’ve been telling stories in the café all day. They’ll want one like somebody’s, and to know whose.', 'There’s a lot of old neighbours out tonight. They’ll want one like somebody’s, so they can remember it.'],
    right: 'I was THERE when that broke! Well, I was next door. I heard it. I’m having that.',
    wrong: 'They wanted one like somebody’s, for the story.',
  },
  'new-baby': {
    heard: ['There’s a new baby about, with a very good arm. It all comes straight back. Something bendy, for our sakes.', 'Somebody’s after a present for a baby. It’s to be bendy, so it can hit a wall and not mind.'],
    right: 'It bends! Look. Oh, it bounces as well. Good. It’s going to.',
    wrong: 'It was for the baby, so it had to be bendy.',
  },
}

/** When it was something else. Nobody minds, and it is still for sale. */
export const notForThem: readonly string[] = [
  'Somebody picks it up, says “ooh”, and puts it down again. It was quite a good “ooh”.',
  'It gets some nice looks. Nobody was after one of those tonight, that’s all.',
  'Somebody asks if it comes in a different sort. You say that this is the sort it comes in.',
  'They all have a look at it, on the way to looking at something else.',
]

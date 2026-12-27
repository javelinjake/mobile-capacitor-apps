import type { FrontId } from '../rules/at-the-front'

/** What whoever minds the stall has heard about who is out tonight, two ways, and what is said when you have the right thing at the front. */
export const frontWords: Record<FrontId, { heard: readonly [string, string], right: string }> = {
  'wedding': {
    heard: ['There’s a wedding this week, and nobody’s got them anything. They’ll be after something a bit fancy.', 'Somebody’s getting married. Everybody’s left it until now. It’s got to look as though they didn’t.'],
    right: 'Oh, that’s got a shine on it. Nobody’ll know I got it tonight. You won’t say, will you?',
  },
  'birthdays': {
    heard: ['Three birthdays this week, and they’ve all got everything. It wants to be one you drew yourself.', 'Somebody’s saying that shops are all the same. Show them something out of your own head.'],
    right: 'I’ve never seen one of those. Has anybody? No? Then that’s the one.',
  },
  'no-change': {
    heard: ['It’s the day before payday. They’ll all be out, and they’ll all be counting it in their pockets.', 'There’s a lot of them out with their pocket money. I’d not frighten them, if I were you.'],
    right: 'I’ve got that! I’ve actually got that. Hang on, some of it’s in my shoe.',
  },
  'raffle': {
    heard: ['Somebody’s had a win on the raffle. They’re telling everybody, and they’re not looking at any tickets.', 'There’s somebody out with their first wages. They want to buy their mum the best thing here, whatever it is.'],
    right: 'Is that the best one? That’s the one, then. No, I don’t want to know. Oh. Well, I know now.',
  },
  'old-times': {
    heard: ['They’ve been telling stories in the café all day. Who had what, and who sat on it.', 'There’s a lot of old neighbours out tonight. They’ll want something they can say they remember.'],
    right: 'I was THERE when that broke! Well, I was next door. I heard it. I’m having that.',
  },
  'new-baby': {
    heard: ['There’s a new baby about, with a very good arm. Everything it’s given comes straight back.', 'Somebody’s after a present for a baby. It’s to be something that can hit a wall, and not mind.'],
    right: 'It bends! Look. Oh, it bounces as well. Good. It’s going to.',
  },
}

/** When it was something else. Nobody minds, and it is still for sale. */
export const notForThem: readonly string[] = [
  'Somebody picks it up, says “ooh”, and puts it down again. It was quite a good “ooh”.',
  'It gets some nice looks. Nobody was after one of those tonight, that’s all.',
  'Somebody asks if it comes in a different sort. You say that this is the sort it comes in.',
  'They all have a look at it, on the way to looking at something else.',
]

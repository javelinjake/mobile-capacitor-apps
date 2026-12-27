import type { MessageId } from '../../../rules/other-light'
import type { Who } from '../../../rules/types'
import type { Idle } from '../../people'
import type { When } from '../../when'
import { hasAnswered, hasMetMerrin, isOtherLightOn } from '../../../rules/other-light'
import { all, any, daysAfter, inMonths, not, seen } from '../../when'

const isOn: When = (_, save) => isOtherLightOn(save)
const hasMet: When = (_, save) => hasMetMerrin(save)
const answered = (id: MessageId): When => (_, save) => hasAnswered(save, id)
/** What you said, back when you were only a light to them. */
const youSaid = (id: MessageId, words: string): When => all(hasMet, (_, save) => save.flashes.said[id]?.answer === words)
/** The light has been seen, and nobody has read a word of it. */
const isAMystery = all(seen('another-light'), not(answered('hello')))
const isExpected = all(answered('coming-over'), not(hasMet))

/** Merrin, off the Skerry. The first three do for a stranger, and the rest are for once you have met. */
export const people: Partial<Record<Who, Idle[]>> = {
  Merrin: [
    { says: 'There are four of us on the Skerry, if you count the goats. The goats count themselves.' },
    { says: 'I’m not used to steps. We’ve got ladders. A step feels like somebody’s gone to a lot of trouble.' },
    { says: 'I talk to the light, over there. It’s only lately it’s had anything to say back.' },
    { when: not(hasMet), says: 'Don’t mind me. I’m to see somebody about a gate. I can wait. I’m good at it.' },
    { when: hasMet, says: 'You can’t come over yet. The landing’s mostly a ladder. I’ve put it on the list.' },
    { when: hasMet, says: 'Mags sent biscuits. I sent the tin back with an egg in it. I don’t know what the rules are.' },
    { when: youSaid('hello', 'SORRY WE ARE LATE'), says: 'You said sorry for being late. I’d had thirty years to think of an answer, and that was it.' },
    { when: youSaid('who-is-that', 'THE PRINTER'), says: 'I had heard of you. A gull turned up with one of your cup hooks. I thought, that’s good work.' },
    { when: youSaid('who-is-that', 'ONLY US'), says: '“Only us”, you said. I read that every night for a week. It’s a good word, us.' },
    { when: youSaid('coming-over', 'KETTLE IS ON'), says: 'Two sugars, and Bex remembered. I only said it the once, and I was nine miles off.' },
    { when: all(hasMet, daysAfter('skerry-handle', 1)), says: 'The gate shuts. I got up in the night to go and shut it again. The goats are furious.' },
    { when: hasMet, says: 'I counted the lines in that handle. A hundred and sixty. You went round a hundred and sixty times, for a gate.' },
    { when: hasMet, says: 'I heard your horn, in the fog. I’d no reason to be out in it. I just went and stood there.' },
    { when: all(hasMet, inMonths('May', 'June', 'July')), says: 'It doesn’t get dark till ten now. That’s a long wait to say good night. I’ve been saving things up.' },
    { when: all(hasMet, inMonths('August')), says: 'Olwen’s giving a cup for a boat that gets across the harbour. I’ve come nine miles. I didn’t like to say.' },
    { when: all(hasMet, inMonths('December')), says: 'We’ve one window on the Skerry. I’ve put a lamp in it, in case anybody’s looking. Are you looking?' },
  ],
}

/** What everybody else has to say about it. */
export const atHome: Partial<Record<Who, Idle[]>> = {
  Bex: [
    { when: isExpected, says: 'I’ve put a mug out, for whoever it is. It’ll have gone cold. I’ll do another.' },
    { when: daysAfter('skerry-handle', 1), says: 'Merrin’s over on Fridays. I’ve said there’s no need to knock. They knock on the jetty.' },
  ],
  Pat: [
    { when: isAMystery, says: 'Nobody knows what that light’s saying. I’ve been telling everybody so all morning.' },
    { when: daysAfter('skerry-handle', 1), says: 'I’ve posted a parcel to the Skerry. There’s no postcode. I put “past the buoy”.' },
  ],
  Arthur: [
    { when: any(isExpected, isAMystery), says: 'I have added the Skerry to the board. It says “Delayed”. It has only been thirty years.' },
  ],
  Ida: [
    { when: isAMystery, says: 'I’d a telescope the whole time, and I only ever pointed it up. You can feel silly at any age, you know.' },
    { when: daysAfter('skerry-handle', 1), says: 'I say good night to Merrin with the shutter. They say it back. It’s a good end to a day.' },
  ],
  Wren: [
    { when: all(isOn, not(hasMet)), says: 'I can do my name in flashes. It takes ages. I’m glad I’m not called Bartholomew.' },
    { when: daysAfter('skerry-handle', 1), says: 'Merrin’s got GOATS. Three of them. I’ve asked Marta. She said, “We’ll see,” and that isn’t no.' },
  ],
  Mags: [
    { when: answered('ours-broke'), says: 'I leave a tin on the half-way buoy, and it comes back with something else in! Best shop I’ve ever been to!' },
  ],
  Noor: [
    { when: daysAfter('skerry-handle', 1), says: 'Merrin filled in the form. Under “Reason for visit” it says “Gate”. Then it says “and to say hello”.' },
  ],
}

export const neat: Partial<Record<Who, readonly string[]>> = {
  Merrin: ['I can’t find the join. I’ve been looking for it with my thumb the whole way over.'],
}

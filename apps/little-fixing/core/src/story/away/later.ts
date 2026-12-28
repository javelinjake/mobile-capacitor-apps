import type { Later } from './types'

/**
 * What each place says once it has written before, by its id. They know you by then, so nobody introduces themselves twice,
 * and the end of the letter and the thank-you take turns with the ones they began with.
 */
export const later: Record<string, Later> = {
  'ferry': {
    hello: 'It’s the ferry hut again. We’ve put your last parcel up on a shelf. Not what was in it. The parcel.',
    bye: 'That’s the ferry now. It’s early, so somebody’s in for a surprise, and it’s us.',
    extra: 'We’ve told everybody who’s got off here since. That’s two people and a wheelbarrow.',
  },
  'mountain-hut': {
    hello: 'Good day again from very high up. The goat remembers your address. It was the tastiest one yet.',
    bye: 'The cloud has reached the door, and we’re polite, so we must let it in.',
    extra: 'We shouted your name off the top. It came back four times, and each time it sounded more pleased.',
  },
  'bakery': {
    hello: 'It’s the bakery. We’ve written to you before, and you may still be finding the flour.',
    bye: 'The timer’s gone. I don’t know what I set it for, but it’ll be brown by now.',
    extra: 'We baked your name on a loaf. It rose, so you’re a good deal longer than you were.',
  },
  'night-buses': {
    hello: 'Night buses here again. We’ve kept your last postmark on the dashboard of the number four, for luck.',
    bye: 'Here’s the last bus. After that it’s the first bus. It’s the same bus.',
    extra: 'We’ve put you up on the front of the number nine. It says your name, and then “Sorry, not in service”.',
  },
  'olive-press': {
    hello: 'Greetings again from under the tree. It is another tree. The first one is resting.',
    bye: 'An olive has just fallen on this letter. I take it as a full stop.',
    extra: 'We told the oldest tree about you. She has said nothing for six hundred years, but I saw a leaf move.',
  },
  'library-van': {
    hello: 'It’s the library van. We’ve looked you up again, and you’re in now, between Meadows and Mice.',
    bye: 'Somebody’s asked for a book with a blue cover. This may take until spring.',
    extra: 'We read your last note out at story time. They asked for it twice, and they’d like there to be a bear in it.',
  },
  'weather-station': {
    hello: 'Here is the weather: the same. We were asked to say so by the weather. Now, about this.',
    bye: 'The needle’s just gone all the way round. We’ll go and see if it’s the needle or the wind.',
    extra: 'We put you in the forecast. “Bright”, it said. People went out without their coats.',
  },
  'puppet-theatre': {
    hello: 'Dear mender! We’re twenty now. The new one is a goose, and it’s already running things.',
    bye: 'The king has got his string round the queen, so I must go and marry them, or undo them.',
    extra: 'We’ve made a puppet of you. It’s got lovely big hands. The princess has asked who it is.',
  },
  'lock': {
    hello: 'It’s Slackwater. There’s been a second duck. We thought that you’d want to know before anything else.',
    bye: 'There’s a boat coming. It’ll be here by Thursday, so I’d better get the kettle on.',
    extra: 'We opened both gates for you, and then shut them again. It took all morning. It was magnificent.',
  },
  'sheep-station': {
    hello: 'G’day again from Dry Gully. It rained since we last wrote. We’ve named it. It was called Kevin.',
    bye: 'I’ve got to count the sheep, and every time I start, somebody finds me asleep.',
    extra: 'The dog brought your parcel in, and wouldn’t let the sheep near it. That’s his highest award.',
  },
  'village-hall': {
    hello: 'The committee has met again. You’re under Matters Arising, which is above Drains, so well done.',
    bye: 'We’ve run out of time, because the hall’s booked. It’s us who booked it, for the next meeting.',
    extra: 'There was a vote of thanks. All in favour, but for one, who’d only put a hand up to ask about the drains.',
  },
  'tea-garden': {
    hello: 'The cloud’s gone up, and we can see the next hill. It’s got people on it. We’ve all waved.',
    bye: 'A monkey has the lid of the sugar. We’re going to ask for it back, very nicely, with a banana.',
    extra: 'We’ve named a tea after you. It’s strong and it’s quick, and it goes with everything.',
  },
  'signal-box': {
    hello: 'It’s Pennywhistle Junction. We’ve got four trains a day now. My arm’s never been so strong.',
    bye: 'That’s the bell. It’s two for a train, and three for a cow. That was three.',
    extra: 'I put every signal to green for you. Nothing was coming, but it did look like a party.',
  },
  'observatory': {
    hello: 'Good evening again, from the dome. We found a new star last week. Then somebody wiped the glass.',
    bye: 'The clouds have opened, so I must go. The moon doesn’t like to be kept waiting. It’s got a face for it.',
    extra: 'We turned the big telescope your way. We saw a hill. We’re sure that you’re just behind it.',
  },
  'fish-market': {
    hello: 'It’s Kippersund. We’ve kept this letter away from the herring, so it only smells of the cod.',
    bye: 'A gull has its eye on this pen, so I’ll finish while I still',
    extra: 'We rang the bell and gave you a price. You went for more than the halibut, and it’s taken it badly.',
  },
  'cheese-cave': {
    hello: 'I write by candle again. It’s the same candle. We don’t hurry here, and neither does the candle.',
    bye: 'Number two hundred and twelve has begun to hum. I must go and see if it’s a tune.',
    extra: 'We told the cheeses. One of them has gone a little blue, but we think that it’s from joy.',
  },
  'bell-tower': {
    hello: 'WE’RE WRITING THIS ONE MORE QUIETLY. Is that better? We can’t tell. We’ve never been able to tell.',
    bye: 'Somebody’s let go of a rope that they shouldn’t have. I can see their shoes going past the window.',
    extra: 'We tried to ring your name. It’s got the wrong number of bells in it, so we rang “Susan”, but we meant you.',
  },
  'hotel': {
    hello: 'The hotel remembers you warmly. The hotel is up to three guests, though one of them may be a coat.',
    bye: 'Dinner is at eight. It’s soup. It has, in many ways, always been soup.',
    extra: 'The hotel has named a room after you. It’s a very nice cupboard, and it has a view of the stairs.',
  },
  'desert-post': {
    hello: 'We’ve got a new camel for the post. It’s faster, but it doesn’t always tell us where it’s going.',
    bye: 'The wind has turned over the page for me, so I believe that I’ve finished.',
    extra: 'We raised the flag for you, and the wind came specially. We had to dig out the office, but it was worth it.',
  },
  'lighthouse': {
    hello: 'Stub Point again. We blinked on Tuesday, as we said. If you blinked back, sorry, we were having tea.',
    bye: 'The kettle and the foghorn have gone off together. One of them needs me.',
    extra: 'We went up and polished the lamp in your honour. Now we can see how much there is to do in the kitchen.',
  },
  'school': {
    hello: 'There are six children in this school now. The new one doesn’t chew pens. We’ve given it until Friday.',
    bye: 'It’s gone quiet in the next room. That’s never good, so I’ll stop here.',
    extra: 'They’ve done a play about you. It was mostly horses. You came on at the end, and they all cheered.',
  },
  'botanic-garden': {
    hello: 'The flower has nine years to go now. We’re watching it in turns, and one of us has just sneezed on it.',
    bye: 'The vine’s got hold of my sleeve. I don’t think that it means anything by it, but it’s time I went.',
    extra: 'We told the plants, because it’s good for them to be talked to. The fern has come out in fronds.',
  },
  'ice-rink': {
    hello: 'We’re all out of plaster, thank you for asking. You didn’t, but you’ve got that sort of face, we think.',
    bye: 'The big ice machine’s off by itself again. I’ll have to walk after it. Nobody can run in here.',
    extra: 'Somebody tried to skate your name. They got as far as the first letter, and then the wall. It’s a good letter.',
  },
  'balloon-field': {
    hello: 'We set off to see you again. We’ve had a lovely time, wherever it was. They do a good pie there.',
    bye: 'We’re going up now. This’ll be posted from wherever we come down, so do look at the stamp.',
    extra: 'We went up and waved at your village. Somebody waved back, or else they were hanging out a shirt.',
  },
}

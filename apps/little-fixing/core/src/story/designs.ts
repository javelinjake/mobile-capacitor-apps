/**
 * The drawings you have picked up, in words. Nobody needs any of these. That is what is nice about them. `about` is on the
 * page of drawings, before you have made one, and `does` is what it turns out to be good for.
 */
export interface DesignWords {
  about: string
  does: string
}

export const designWords: Record<string, DesignWords> = {
  'toast-rack': { about: 'Holds four slices, and keeps them exactly as cold as each other.', does: 'It does letters as well. It’s better at letters.' },
  'little-lamp': { about: 'About as tall as an egg cup, with a shade on. It would like to be asked to stay up.', does: 'There’s no bulb in it. In something that glows, it doesn’t need one.' },
  'dancing-bird': { about: 'Wind it up and it goes round. It’s the same bird from every side.', does: 'It dances for as long as it takes to put the kettle on.' },
  'walking-mouse': { about: 'It walks to the edge of the table, and stops, and thinks about it.', does: 'It’s been to the end of the shelf and back. The cat’s pretending not to know.' },
  'egg-timer': { about: 'Three minutes, going round. Four if you don’t look at it.', does: 'It goes ping at three minutes. It has no idea about eggs.' },
  'tea-spoon': { about: 'A spoon. There’s always one fewer than you thought.', does: 'It stirs. It’s nice to have made something that only stirs.' },
  'tiny-tram': { about: 'The number 12, small enough to lose in a pocket. All the wheels go round.', does: 'It runs along the skirting board, and it’s never late.' },
  'biscuit-tin-lock': { about: 'A lock for a biscuit tin, with three numbers on it. All three of them turn.', does: 'It slows everybody down by about a minute. So that’s a minute.' },
  'toy-boat': { about: 'Floats in a bath, or a puddle, or a sink with the washing up in.', does: 'It floats. You’ve checked. You had to run a bath specially.' },
  'glasses-stand': { about: 'Somewhere to put your glasses, so you can find them without your glasses.', does: 'It’s got a nose. People say good morning to it.' },
  'rubber-chicken': { about: 'You squeeze it. That’s everything there is to know about it.', does: 'It makes that noise. It makes it again when you put it down.' },
  'bee': { about: 'A bee, about the size of a real one’s ambitions.', does: 'It doesn’t do anything. The other bees have been very nice about it.' },
  'lighthouse-night-light': { about: 'A lighthouse for beside the bed. The light goes round, slowly, and minds its own business.', does: 'It’s the only lighthouse for miles that’s never had a day off.' },
  'door-key-ring': { about: 'A ring for a front door key, with a small front door on it.', does: 'The little door opens. There’s nobody in.' },
  'postcard-holder': { about: 'Holds a dozen postcards, all looking the same way.', does: 'A dozen postcards, stood up straight. It looks like somebody’s expecting news.' },
  'counting-frog': { about: 'Press its back and it counts one more. It goes up to 999, and then it’s surprised.', does: 'It’s counted everybody who’s picked it up. That was mostly you.' },
  'rocking-horse': { about: 'A rocking horse for somebody about as big as a teapot.', does: 'It rocks if a tram goes by. It rocks a bit longer than it needs to.' },
  'fold-up-boat': { about: 'Folds flat as an envelope. Then it’s a boat. Then it’s an envelope again.', does: 'It’s a boat just now. It’s good to have one ready.' },
  'second-place-cup': { about: 'A cup for coming second. It’s a bit bigger than the first place one.', does: 'It’s got SECOND on it, in the sort of letters most people save for first.' },
  'giant-paper-clip': { about: 'A paper clip the size of a shoe, for the thicker sort of form.', does: 'It’s holding one piece of paper. You could say it’s got time on its hands.' },
}

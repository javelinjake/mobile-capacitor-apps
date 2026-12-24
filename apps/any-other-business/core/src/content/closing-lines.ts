import type { Meter } from '../types'

/** What the clerk adds at the bottom of the minutes, about whichever meter is nearest an end. */
export const CLOSING_LINES: Record<Meter, { low: string[], high: string[] }> = {
  residents: {
    low: [
      'The clerk notes that somebody is going door to door with a pen.',
      'The clerk notes that nobody held the door for the chair.',
      'The clerk notes that the tea was made, but not for everybody.',
    ],
    high: [
      'The clerk notes that somebody has knitted the chair a chair.',
      'The clerk notes that the next town has been asking about you.',
      'The clerk notes the clapping. There was no motion for clapping.',
    ],
  },
  budget: {
    low: [
      'The clerk notes that these minutes are on the back of a bill.',
      'The clerk notes that two men came to look at the bench.',
      'The clerk notes that the biscuits have been cut in half.',
    ],
    high: [
      'The clerk notes that a county car has driven past twice, slowly.',
      'The clerk notes that the tin no longer shuts.',
      'The clerk notes that the treasurer has started humming.',
    ],
  },
  echo: {
    low: [
      'The clerk notes that somebody asked him what the council was.',
      'The clerk notes that the public gallery was a coat.',
      'The clerk notes that The Echo sent a photograph of a hedge.',
    ],
    high: [
      'The clerk notes the van outside, and the dish on top of it.',
      'The clerk notes that his mother rang. She’d seen it on the news.',
      'The clerk notes that he now has a hairdresser.',
    ],
  },
  ducks: {
    low: [
      'The clerk notes that the ducks have packed. They only own bread.',
      'The clerk notes that the ducks were present, but facing away.',
      'The clerk notes how quiet the pond is.',
    ],
    high: [
      'The clerk notes the ducks are sitting closer than last month.',
      'The clerk notes that he was asked to move along the bench.',
      'The clerk notes a second gavel. It’s damp.',
    ],
  },
}

/** When nothing is close to an end. */
export const CALM_LINES = [
  'The clerk notes nothing. He has underlined it.',
  'The clerk notes that it went rather well, and is suspicious.',
  'The clerk notes that everybody went home by the same door.',
  'The clerk notes that he had time to sharpen a pencil.',
]

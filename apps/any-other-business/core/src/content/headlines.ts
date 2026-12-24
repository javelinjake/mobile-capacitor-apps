import type { Meter, Side } from '../types'
import type { RegularId } from './regulars'

/** The pictures The Echo can print. `portrait` is whoever brought the motion, caught off guard. */
export const PICTURE_IDS = [
  'portrait',
  'car',
  'lake',
  'ferry',
  'van',
  'door',
  'church',
  'calendar',
  'bench',
  'cake',
  'statue',
  'pothole',
  'sign',
  'ballot-box',
] as const

export type PictureId = typeof PICTURE_IDS[number]

export interface FrontPage {
  id: string
  headline: string
  /** {title} is what the minutes call the motion. */
  story: string
  picture: PictureId
}

/** A front page about one thing in particular, and the decisions that earn it. */
export interface StoryPage extends FrontPage {
  when: { motion: string, side: Side }[]
}

export const STORY_PAGES: StoryPage[] = [
  {
    id: 'own-car',
    headline: 'Chair fines own car, calls it “a strong result”',
    story: 'The council has raised £60 by fining its own chair. “I moved that car in my mind,” said the chair.',
    picture: 'car',
    when: [{ motion: 'car', side: 'yes' }, { motion: 'fine-2', side: 'yes' }, { motion: 'fine-3', side: 'yes' }],
  },
  {
    id: 'what-car',
    headline: '“What car?” asks chair, from inside car',
    story: 'The chair has denied owning a car, driving a car, and being parked. The interview ended when the lights changed.',
    picture: 'car',
    when: [{ motion: 'car', side: 'no' }, { motion: 'fine-2', side: 'no' }, { motion: 'fine-4', side: 'no' }],
  },
  {
    id: 'lake-official',
    headline: 'Pond “always felt like a lake”, says pond',
    story: 'It’s two feet deep and now it’s on the map. Swimmers are advised to lie down.',
    picture: 'lake',
    when: [{ motion: 'lake', side: 'yes' }, { motion: 'lifeguard', side: 'yes' }, { motion: 'sea', side: 'yes' }],
  },
  {
    id: 'four-hundred-signs',
    headline: '400 signs found in bin, all saying “lake”',
    story: 'The council says it has never heard of a lake. The bin is now the best-signposted place in the county.',
    picture: 'sign',
    when: [{ motion: 'lake', side: 'no' }, { motion: 'sign-glare', side: 'yes' }],
  },
  {
    id: 'ferry-launch',
    headline: 'Ferry service cuts pond crossing to nine minutes',
    story: 'Walking round takes one. “It isn’t about the time,” said the captain, a duck, looking at the horizon. It’s a hedge.',
    picture: 'ferry',
    when: [{ motion: 'ferry', side: 'yes' }, { motion: 'ferry-2', side: 'yes' }],
  },
  {
    id: 'chips-at-last',
    headline: 'Ducks “fine with it”, confirms man selling chips',
    story: 'A chip van now stands by the pond. The ducks were unavailable for comment because their mouths were full.',
    picture: 'van',
    when: [{ motion: 'kev-van', side: 'yes' }, { motion: 'lake-fish', side: 'yes' }, { motion: 'kev-hours', side: 'yes' }],
  },
  {
    id: 'blue-spreads',
    headline: 'Door still blue. Council “monitoring the door”',
    story: 'Experts fear it could reach the porch by spring. Residents are advised to stay calm and knock as normal.',
    picture: 'door',
    when: [{ motion: 'blue-door', side: 'no' }, { motion: 'blue-street', side: 'no' }, { motion: 'blue-party', side: 'no' }],
  },
  {
    id: 'roof-bill',
    headline: 'The Lord provides invoice',
    story: 'The church has a new roof and the council has a new overdraft. “He moves in expensive ways,” said Rev. Dove.',
    picture: 'church',
    when: [{ motion: 'roof', side: 'yes' }, { motion: 'walls', side: 'yes' }, { motion: 'dove-organ', side: 'yes' }],
  },
  {
    id: 'mr-june',
    headline: 'Chair is Mr June. Scone “held up well”',
    story: 'The WI calendar has sold out twice. Readers who’d like the picture removed from this page should turn it over.',
    picture: 'calendar',
    when: [{ motion: 'calendar', side: 'yes' }, { motion: 'reprint', side: 'yes' }, { motion: 'signing', side: 'yes' }],
  },
  {
    id: 'bench-turns',
    headline: 'Bench turned round after only 50 years',
    story: 'It now faces the other way. The other way has asked for more notice next time.',
    picture: 'bench',
    when: [{ motion: 'bench-turn', side: 'yes' }, { motion: 'bench-back', side: 'yes' }, { motion: 'bench-spin', side: 'yes' }],
  },
  {
    id: 'cake-advance',
    headline: 'Cake stall takes high ground',
    story: 'The second table went up at dawn. There were no casualties, but there was a lot of jam.',
    picture: 'cake',
    when: [{ motion: 'cake-table', side: 'yes' }, { motion: 'cake-road', side: 'yes' }, { motion: 'cake-border', side: 'yes' }],
  },
  {
    id: 'statue-up',
    headline: 'Statue unveiled by statue’s own subject',
    story: 'Mr Featherstone wept at the likeness, then asked it to move over. It’s twice his size, “for modesty”.',
    picture: 'statue',
    when: [{ motion: 'statue', side: 'yes' }, { motion: 'statue-tail', side: 'yes' }, { motion: 'rare-royal', side: 'yes' }],
  },
  {
    id: 'pothole-alan',
    headline: 'Pothole named Alan “has more depth than chair”',
    story: 'The hole in Duck Lane now has a garden, a permit and a fan club. The road says it was never asked.',
    picture: 'pothole',
    when: [{ motion: 'pothole', side: 'no' }, { motion: 'pothole-listed', side: 'yes' }, { motion: 'pothole-party', side: 'yes' }],
  },
  {
    id: 'ducks-vote',
    headline: 'Ducks get vote. Count expected to take until spring',
    story: 'Forty new voters queued from dawn, in a line, behind their mother. Turnout was described as “damp”.',
    picture: 'ballot-box',
    when: [{ motion: 'duck-votes', side: 'yes' }, { motion: 'duck-count', side: 'yes' }, { motion: 'quentin-ducks', side: 'yes' }],
  },
]

/** For everything else: what the biggest swing did, and to whom. Two of each, so a term rarely repeats one. */
export const SWING_PAGES: Record<Meter, { up: FrontPage[], down: FrontPage[] }> = {
  residents: {
    up: [
      {
        id: 'residents-up-1',
        headline: 'Village “quite pleased”, doctors baffled',
        story: 'It follows the matter of “{title}”. One man smiled. He’s been told to take the week off.',
        picture: 'portrait',
      },
      {
        id: 'residents-up-2',
        headline: 'Chair waved at, on purpose',
        story: 'It happened after “{title}”. Witnesses say it was the whole wing, not just the end.',
        picture: 'portrait',
      },
    ],
    down: [
      {
        id: 'residents-down-1',
        headline: 'Village not cross, just disappointed, then cross',
        story: 'Feelings are running high over “{title}”. Several curtains were closed quite hard.',
        picture: 'portrait',
      },
      {
        id: 'residents-down-2',
        headline: 'Strongly worded letter runs out of paper',
        story: 'It was about “{title}”. The last nine pages are on the back of a menu, and they’re the best bit.',
        picture: 'portrait',
      },
    ],
  },
  budget: {
    up: [
      {
        id: 'budget-up-1',
        headline: 'Council finds money. Council surprised',
        story: 'It came from “{title}”, and it’s been counted four times. The treasurer has asked to be left alone with it.',
        picture: 'portrait',
      },
      {
        id: 'budget-up-2',
        headline: 'Village rich enough for second biscuit',
        story: 'Thanks to “{title}”, there’s money in the tin. The tin has been moved, and we’ve been asked not to say where.',
        picture: 'portrait',
      },
    ],
    down: [
      {
        id: 'budget-down-1',
        headline: 'Council spends it all, asks what “it” was',
        story: 'The money went on “{title}”. What’s left is a button and a voucher for a car wash.',
        picture: 'portrait',
      },
      {
        id: 'budget-down-2',
        headline: 'Tin empty. Tin “still a very nice tin”',
        story: 'It follows “{title}”. The council will be saving money by meeting faster.',
        picture: 'portrait',
      },
    ],
  },
  echo: {
    up: [
      {
        id: 'echo-up-1',
        headline: 'We’ve never sold this many papers',
        story: 'It’s all down to “{title}”. The Echo would like to thank the chair, and ask what they’re doing next week.',
        picture: 'portrait',
      },
      {
        id: 'echo-up-2',
        headline: 'Reporter “didn’t have to make any of this up”',
        story: 'Our reporter was in the room for “{title}”, and has now used up every exclamation mark until spring.',
        picture: 'portrait',
      },
    ],
    down: [
      {
        id: 'echo-down-1',
        headline: 'Council meets. Nothing further to report',
        story: 'There was “{title}”, and then everyone went home. We’ve made the picture bigger to fill the space.',
        picture: 'portrait',
      },
      {
        id: 'echo-down-2',
        headline: 'This page was going to be about something',
        story: 'It was “{title}”, which sounded better than it was. The crossword continues on pages two to nine.',
        picture: 'portrait',
      },
    ],
  },
  ducks: {
    up: [
      {
        id: 'ducks-up-1',
        headline: 'Quack',
        story: 'Quack “{title}” quack quack. A translation of this story is on page nine. It’s mostly about bread.',
        picture: 'portrait',
      },
      {
        id: 'ducks-up-2',
        headline: 'Pond hails “best chair since the egg”',
        story: 'The ducks are said to be delighted by “{title}”. They’ve formed a line outside the hall, and it isn’t moving.',
        picture: 'portrait',
      },
    ],
    down: [
      {
        id: 'ducks-down-1',
        headline: 'Ducks turn backs, in formation',
        story: 'They’re unhappy about “{title}”. They’ve been facing the hedge since Tuesday, and the hedge is feeling it.',
        picture: 'portrait',
      },
      {
        id: 'ducks-down-2',
        headline: 'Pond “not itself lately”, says pond',
        story: 'It’s been quiet since “{title}”. One duck was seen looking at brochures.',
        picture: 'portrait',
      },
    ],
  },
}

/** The small story at the bottom of the page, about somebody else who spoke that month. */
export const SIDE_STORIES: Record<RegularId, { title: string, text: string }> = {
  gerald: { title: 'Duck seen with clipboard', text: 'He says it’s “just a clipboard”.' },
  rook: { title: 'Clerk smiles', text: 'It was wind. He’s asked for a correction.' },
  brenda: { title: 'Goose “just walking past”', text: 'Eleven times. She waved at our reporter by name.' },
  kev: { title: 'Lost: one fork', text: 'Wooden. Sentimental. Ask at the van.' },
  sandra: { title: 'Teaspoons down again', text: 'The treasurer is looking into it, and at it.' },
  nigel: { title: 'Kerb news', text: 'Still there. Still, he says, “not right”.' },
  anand: { title: 'On this day in 1974', text: 'It rained. Dr Anand remembers it as better rain.' },
  dot: { title: 'WI “not up for debate”', text: 'President available for no comment.' },
  pike: { title: 'Small ad refused', text: 'Cllr Pike felt the font set a precedent.' },
  featherstone: { title: 'Manor open Sunday', text: 'Bring a coat. Look at him first, then the gardens.' },
  maureen: { title: 'Hall key safe', text: 'She checked. Then she checked the checking.' },
  olive: { title: 'Letters: “Why?”', text: 'From Olive, aged 9. We didn’t have an answer.' },
  dove: { title: 'Church notices', text: 'Bring a hat. If wet, inside. If inside, still wet.' },
  clive: { title: 'Noise complaint', text: 'Received by telephone, from some distance away.' },
  quentin: { title: 'About this paper', text: 'Written, printed and mostly bought by Quentin Swift.' },
}

/** From the lowest Ducks to the highest. The forecast is always about the ducks. */
export const WEATHER: { below: number, text: string }[] = [
  { below: 20, text: 'Sunny, which is no use to a duck.' },
  { below: 40, text: 'Dry. There have been complaints.' },
  { below: 60, text: 'Some rain, some not. Nobody’s happy.' },
  { below: 80, text: 'Wet, with a wet spell later.' },
  { below: 101, text: 'Lovely, for ducks. As usual.' },
]

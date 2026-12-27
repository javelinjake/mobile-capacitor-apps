import type { Scene } from '../../types'
import type { When } from '../../when'
import { isAllPutRight } from '../../../rules/sets'
import { isVillageOpen, stageOf, villageCalled } from '../../../rules/villages'
import { tell, voice } from '../../say'
import { after, all, between } from '../../when'

const perpetua = voice('Perpetua')
const osk = voice('Osk')
const jory = voice('Jory')

const here = villageCalled('nether-creak')
/** All eleven, and not one of them drooping or cracked: everything in the village goes round in the last scene. */
const isAllMended: When = (village, save) => isAllPutRight(village, save, here.id)
/** Osk has seen it from the other side, and has come over to be sure. */
const isTheFlagUp = after(...here.side)

/** From getting off the railcar for the first time to the wheel turning, in the order they come. */
export const scenes: Scene[] = [
  {
    id: 'arriving-nether-creak',
    rooms: ['nether-creak'],
    cast: ['Osk'],
    when: (_, save) => isVillageOpen(save, 'nether-creak'),
    says: [
      osk('Ferry! Sorry. Force of habit. You’re not even near the water yet.'),
      osk('This is Nether Creak. That’s it there, and that’s the rest of it over there. It’s eleven yards between them.'),
      osk('I’ve got the ferry. She’s got the mill. The mill’s stopped, so everything has. It all ran off that wheel.'),
      osk('If it’s meant to go round, and it doesn’t, that’s us. Tell them I sent you. Don’t tell her that.'),
    ],
  },
  {
    id: 'about-a-gate',
    with: 'Jory',
    when: (_, save) => stageOf(save, here) !== 'jobs' && save.fitted['flag-clips'] === undefined,
    says: [
      jory('You’ve noticed, haven’t you? Osk never lands over there. They had a falling, er.'),
      tell('You think it’s “out”.'),
      jory('Tree. No. Out! They fell out. It was the gate on the path. In 1998. One of them left it open.'),
      jory('Or shut. And the goose got through. And each of them’s been waiting for the other to say, er.'),
      jory('You know. That word. It’s a short one. I never get that one right either.'),
    ],
  },
  {
    id: 'the-other-bank',
    rooms: ['nether-creak'],
    cast: ['Osk', 'Perpetua', 'Jory'],
    when: isTheFlagUp,
    leads: 'The ferry’s landed at the mill, with Osk on it',
    says: [
      tell('The ferry has come right up to the landing stage. Osk is standing on the mill’s side of the water.'),
      osk('I saw the flag.'),
      perpetua('Did you? I never thought. I only put it up for the air.'),
      osk('It’s the gate. It’s half open.'),
      perpetua('Half shut.'),
      tell('Nobody says anything. The goose goes by, in no hurry at all.'),
      osk('I think it might have been me.'),
      perpetua('I think it might have been me.'),
      jory('Sorry!'),
      tell('They both look at Jory.'),
      jory('That’s it. That’s the word. I got it right.'),
      perpetua('There’s jam. If you’re stopping. It’s this year’s. I didn’t keep the other one.'),
    ],
  },
  {
    id: 'nether-creak-mended',
    rooms: ['nether-creak'],
    cast: ['Perpetua', 'Osk', 'Jory'],
    when: all(isAllMended, between(0, 24)),
    leads: 'Everybody’s out by the mill wheel',
    says: [
      perpetua('Come and stand by us. I’ve had a word with the wheel. I did most of the talking.'),
      osk('I’ve told the frogs to look this way. I can’t promise anything.'),
      perpetua('Right. I’ll do the sluice. If it doesn’t turn, nobody’s to say a thing to it.'),
    ],
    opens: { kind: 'finale', village: 'nether-creak' },
  },
]

import type { RewardId } from '../../rules/rewards'
import type { Scene } from '../types'
import { canBeAsked, isPartyOn, isPartyOver, PARTY, PARTY_ASKED } from '../../rules/party'
import { hasReward } from '../../rules/rewards'
import { houseSteps } from '../../rules/sets'
import { tell, voice } from '../say'
import { all, between, isPlanted, not, seen } from '../when'

const bex = voice('Bex')
const pat = voice('Pat')
const mags = voice('Mags')
const fitz = voice('Fitz')
const olwen = voice('Olwen')
const arthur = voice('Arthur')
const tomasz = voice('Tomasz')
const ida = voice('Ida')

const nothingLeft = fitz('I have been round the whole allotment, and there is nothing left to complain about. I had to sit down.')

const given = (id: RewardId): Scene['when'] => (_, save) => hasReward(save, id)

/**
 * There is nothing left to mend in a place, and whoever is there has noticed. What they give you is yours already by the
 * time they say so, so nobody who walks past them misses anything but the words.
 */
export const thankYous: Scene[] = [
  {
    id: 'reward-home-shelf',
    rooms: ['bedroom'],
    cast: ['Bex'],
    leads: 'Bex is up in your room with a hammer',
    when: given('home-shelf'),
    says: [
      bex('Don’t look yet. All right, look. It’s a shelf. It was a bit of the canoe that I’d gone off.'),
      bex('That’s four things you’ve mended in here. I kept the first go at every one. They’re under my bed.'),
      bex('So put some up. Things ought to be looked at. That’s what I tell the canoe.'),
    ],
    opens: { kind: 'home-shelf' },
  },
  {
    id: 'reward-airing-cupboard',
    rooms: ['bathroom'],
    cast: ['Bex'],
    leads: 'Bex is in the airing cupboard',
    when: given('airing-cupboard'),
    says: [
      bex('Look in the airing cupboard. Not at that. Behind the towels.'),
      bex('Nothing in here drips any more, so it’s as dry as toast. I’ve put your filament in.'),
      bex('Pat says damp plastic pops and spits. This won’t. It’ll be the best behaved plastic on the coast.'),
      tell('A dry spool goes further. So will every one you’ve already started.'),
    ],
  },
  {
    id: PARTY_ASKED,
    with: 'Bex',
    when: (_, save) => canBeAsked(save),
    says: [
      bex('I’ve been all round the house, and I can’t find one thing wrong with it. I looked in the oven.'),
      bex('So I’ve asked some people round. Tonight, at six. It’s only a housewarming.'),
      bex('I’ve put five mugs out. Do you think that’s enough?'),
    ],
  },
  {
    id: PARTY,
    rooms: ['kitchen'],
    cast: ['Bex'],
    leads: 'Everybody’s round at yours',
    when: (_, save) => isPartyOn(save),
    says: [
      bex('It wasn’t enough mugs.'),
      tell('It’s everybody. They’re all in your kitchen, and up your stairs, and one of them’s in the bath.'),
      bex('Five. I put five out every morning, for years. I thought, well. You never know.'),
      tell('There’s a tin on the table with three drawings in it. Every one of them is signed by everybody.'),
      bex('They’re for you to print. We each thought of something. Then we had to have a vote.'),
      bex('Go on. Go round and say hello. They’ve all come to look at the plug.'),
    ],
    designs: houseSteps.at(-1)!.designs,
  },
  {
    id: 'after-the-housewarming',
    rooms: ['bedroom'],
    when: (_, save) => isPartyOver(save),
    says: [
      tell('There are twenty mugs in the sink. Nobody knows whose most of them are.'),
      tell('There’s a lamp on in every window. Somebody lit them all, and nobody’s turned one off. You leave them.'),
    ],
  },
  {
    // She is up at the greenhouse from half past five.
    id: 'reward-pats-window',
    with: 'Pat',
    when: all(given('pats-window'), between(7, 17)),
    says: [
      pat('That’s the whole street. I walked down it this morning, looking for something to tut at. Nothing.'),
      pat('So that’s the good window. It’s had the same jigsaw in it since the jigsaw came out.'),
      pat('Put three of your things in it. I’ll sell one of each a day, at what it says on the ticket.'),
      pat('Nobody haggles in a post office. They’ve tried. I’ve got a face for it.'),
    ],
    opens: { kind: 'pats-window' },
  },
  {
    id: 'reward-harbour',
    with: 'Mags',
    when: given('harbour'),
    says: [
      mags('That’s the harbour done, then! All of it! I rowed round it twice, listening! Not a rattle!'),
      mags('There’s a sandbank, out past the point! Comes up when the tide’s low! Nobody goes! Nobody asks!'),
      mags('Anything the sea’s not sure about, that’s where it puts it! You’ve never seen such things!'),
      mags('I’ll run you out! The little boat’s on the beach, just below the path! Any day! Hop in!'),
    ],
  },
  {
    id: 'reward-maize',
    with: 'Fitz',
    when: all(given('maize'), not(isPlanted('maize', 'bare')), not(seen('reward-maize-in-jars'))),
    says: [
      nothingLeft,
      fitz('So I have planted maize. It’s what your PLA is made of. Did you know that? I have told everybody.'),
      fitz('There will be a spool on your step of a Monday. I am told I can’t enter it as a vegetable.'),
    ],
  },
  {
    // The same, from November until March, when nobody could plant anything.
    id: 'reward-maize-in-jars',
    with: 'Fitz',
    when: all(given('maize'), isPlanted('maize', 'bare'), not(seen('reward-maize'))),
    says: [
      nothingLeft,
      fitz('So there is to be maize, the moment it’s warm. Your PLA is made of it. It’s in jam jars, being encouraged.'),
      fitz('There will be a spool on your step of a Monday. Until it’s up I am buying them. Not a word to the maize.'),
    ],
  },
  {
    id: 'reward-painted-sign',
    with: 'Olwen',
    when: given('painted-sign'),
    says: [
      olwen('It all WORKS! Every nut! I went round with a spanner this morning, and I had to put it away again!'),
      olwen('So I’ve painted you a sign! For the stall! That’s real gold, that is! It’s yellow! Same thing!'),
      olwen('I could read it from the top of the wheel! With my eyes shut! They’ll come from MILES!'),
      tell('More people stop at a stall with a sign on it, and more of what’s in the box will go.'),
    ],
  },
  {
    id: 'reward-window-seat',
    with: 'Arthur',
    when: given('window-seat'),
    says: [
      arthur('This is an announcement. Everything at this station is working. That was the announcement.'),
      arthur('There is one seat on the railcar with a good spring and a window. I have put a card on it.'),
      arthur('The card says TAKEN. Passengers may ask who by. It is by you.'),
      tell('An hour goes by a lot quicker when you can see out.'),
    ],
  },
  {
    // At the belt from nine, and gone for his train at six.
    id: 'reward-big-plate',
    with: 'Tomasz',
    when: all(given('big-plate'), between(9, 18)),
    says: [
      tomasz('It’s all going! The whole works! I ran round it with a watch! I forgot to look at the watch!'),
      tomasz('And look what was behind the belt! Big plates! For little printers! A whole stack of them!'),
      tomasz('Somebody ordered them the week it shut. They’re not late! They’ve been here the entire time!'),
      tell('Every small printer you have takes a bigger plate now, so more goes on at once.'),
    ],
  },
  {
    id: 'reward-night-boats',
    rooms: ['lens-room'],
    cast: ['Ida'],
    leads: 'Ida’s up at the light, and she’s not alone',
    when: given('night-boats'),
    says: [
      ida('Sit there. No. Where you can see out.'),
      ida('I flashed it twice last night, out of hours. Don’t tell Noor. Something flashed twice back.'),
      ida('Then another one. They’ve been going by in the dark all this time. They thought we’d gone.'),
      ida('One’s putting in here of a Friday. He wants to leave you something. I told him you’d fuss.'),
    ],
  },
]

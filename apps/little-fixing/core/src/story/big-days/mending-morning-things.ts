import type { ThingId } from '../../games/mending-morning'

/** The twenty broken things in the bags on Mending Morning, and what the people whose they are have to say about them. */

export interface ThingWords {
  /** In the middle of a sentence. */
  name: string
  /** As it comes out of the bag. */
  brings: string
  /** What you can see for yourself, up close: how it broke, and never in the same words as the answer. */
  sign: string
  /** Turned over: where it lives and what happens to it there, which is what says what the next one should be made of. */
  clue: string
  /** You were right about both. */
  right: string
  /** You were not, so Len has seen to it with tape. */
  taped: string
}

export const mendingThings: Record<ThingId, ThingWords> = {
  // Bex
  'coat-hook': {
    name: 'one of Bex’s coat hooks',
    brings: 'It’s one of my coat hooks. There’s a gentleman upstairs who can’t leave till I find his coat.',
    sign: 'It’s in two, with rough edges, and the halves would still fit together.',
    clue: 'It gets pulled by nine coats at once, love, and one of them’s got a tin of paint in the pocket.',
    right: 'Nine coats, and room for the duffel. You’ve made a hook very happy. I’ve never said that before.',
    taped: 'Len’s taped it, love. It’ll hold a scarf. I’ll tell everybody to come in scarves.',
  },
  'mixer-gear': {
    name: 'the gear out of Bex’s mixer',
    brings: 'It’s off my big mixer, love. It still goes round. The dough doesn’t, but it does.',
    sign: 'One side of it’s gone smooth and shiny, like a boiled sweet somebody’s had a go of.',
    clue: 'It grinds round under enough dough for forty rolls, every morning. And then I have the one.',
    right: 'Oh, that’ll see me out, that will. I’ll name a roll after you. A seeded one.',
    taped: 'So that’s it taped. The rolls might come out a bit chewy, love. Round the tape.',
  },
  'soap-dish': {
    name: 'Bex’s soap dish',
    brings: 'It’s the upstairs soap dish. The soap gets out, and then it’s loose in the house.',
    sign: 'It’s as good as new, right up to the gap at one corner.',
    clue: 'It lives on the edge of the bath, love, and it gets about as wet as whoever’s in it.',
    right: 'A soap that stays where you put it. I’ve had guests who could learn from that.',
    taped: 'He’s used the good tape. I’ll keep the soap in a sock for now. A clean one, love.',
  },
  // Len
  'points-roller': {
    name: 'the roller off Len’s points',
    brings: 'Roller. Off the points. It goes clonk. It used to go clink.',
    sign: 'One side’s been rubbed flat, and it’s as smooth as a pebble.',
    clue: 'Tram rubs over it, forty times a day. That’s eleven tons, that is. More if Bex has been baking.',
    right: 'That’s a clink, that is. You’ll have to imagine the tram.',
    taped: 'Taped it myself. It’ll go clunk. We’ve not had clunk before.',
  },
  'cab-visor': {
    name: 'the flap from Len’s cab',
    brings: 'Flap, out of the cab. It’s drooped. Happens to all of us.',
    sign: 'It’s sagged in the middle, and there’s a drip on the end that’s gone hard.',
    clue: 'Sits in the front window all summer, that, in the sun. So do I. I’ve got a hat.',
    right: 'That’ll still be up when I’m not. That’s a compliment, for a flap.',
    taped: 'Tape. It’ll droop again by August. I’ll squint.',
  },
  // Pat
  'basket-clip': {
    name: 'the clip off Pat’s bicycle basket',
    brings: 'It used to hold my basket on. I only popped into the chip shop.',
    sign: 'It’s sagged right down, and gone hard again with a drip on it.',
    clue: 'I left the bicycle standing in the sunshine for one bag of chips. All right, two bags.',
    right: 'So now it can stand out there as long as it likes. I’ll bring it a chip.',
    taped: 'Tape it is. I’ll go round on the shady side, and tell everybody it’s the scenic way.',
  },
  'satchel-loop': {
    name: 'the loop off Pat’s satchel',
    brings: 'It went on Tuesday, on the steps, and so did nine postcards. I didn’t read them. One was from Wales.',
    sign: 'It’s come in two, with rough edges, and one half would still fit the other.',
    clue: 'It has to bend with me, up every step there is. I did count them. I stopped at the bench.',
    right: 'Oh, it gives! It’s like having a satchel that’s on your side.',
    taped: 'Tape, then. That’s all right. It’s what’s holding most of the post together.',
  },
  'trolley-wheel': {
    name: 'a wheel off Pat’s trolley',
    brings: 'It’s off the post trolley. It was a wheel. If I’m honest, it’s more of an egg now.',
    sign: 'The edge has gone smooth and shiny, and there’s a lot less of it on one side.',
    clue: 'It carries every parcel there is, and somebody on the lane keeps sending off for bricks.',
    right: 'Round! All the way round! I’d forgotten they did that.',
    taped: 'It’s a sort of circle now. It’ll go thup. Well, people will know the post’s on its way.',
  },
  // Wren
  'dinosaur': {
    name: 'Wren’s dinosaur',
    brings: 'He’s called Gerald and his tail came off. Did it hurt? I said sorry to both bits.',
    sign: 'He’s in two. The edges are rough, and his tail would still fit back on him.',
    clue: 'He has to bend, or he can’t sit down for his tea. Did dinosaurs have tea? What time?',
    right: 'He can wag it! Did dinosaurs wag? They do now. Gerald’s the first.',
    taped: 'He’s got a bandage! Is he brave? He looks brave. Can I have a bandage?',
  },
  'castle': {
    name: 'Wren’s castle',
    brings: 'It’s got three towers and it used to have four. Did it move out? Can towers move out?',
    sign: 'It’s as good as new, right up to the gap where the fourth tower was.',
    clue: 'It lives inside, by my bed, and nobody’s allowed to touch it. Not even me. I touch it gently.',
    right: 'Four towers! Now the king can have somebody to stay. Who do kings have to stay?',
    taped: 'One tower’s all tape! Nobody else’s castle’s got that! Can we do the others?',
  },
  'frog': {
    name: 'Wren’s frog',
    brings: 'He’s called Soup and he’s got three feet. Is he still a frog? Is he most of a frog?',
    sign: 'He’s as good as new, right up to the gap where his other foot was.',
    clue: 'You have to be able to squash him, or he doesn’t croak. If I squash you, do you croak?',
    right: 'Croak! He did it with all four feet! Did you hear? Listen again!',
    taped: 'He’s got one boot on! Where’s he going? Why does he only need one?',
  },
  // Marta
  'tongs': {
    name: 'Marta’s tongs',
    brings: 'It was a pair of tongs. I don’t know what it is now. We’ve been calling it the spider.',
    sign: 'The ends have sagged and run together, and there’s a drip on them.',
    clue: 'It goes in boiling water, for one minute. Then somebody wants me, and it isn’t one minute.',
    right: 'So these don’t mind being forgotten about. I’d like to be made of that.',
    taped: 'It’s the spider with tape on. No, leave it. I’ve got quite fond of it.',
  },
  'gate-pin': {
    name: 'the pin from Marta’s stair gate',
    brings: 'It’s the pin from the stair gate. It still shuts. It’s only that now it also opens.',
    sign: 'It’s gone thin at one end, and very smooth, and it shines.',
    clue: 'The gate rubs round on it all day. All day. I can hear it when I’m not there.',
    right: 'It clicked. Do it again. Do you know how long it is since anything clicked?',
    taped: 'Tape’s fine. Wren can get through tape, but it takes four minutes, and I can sit down for four minutes.',
  },
  // Dev
  'clock-foot': {
    name: 'Dev’s alarm clock',
    brings: 'It’s my alarm clock. It leans. I’ve been late by about that much, every night.',
    sign: 'It’s as good as new, right up to the gap at one corner, where a foot was.',
    clue: 'It lives on a shelf, indoors, and it’s never touched. I’ve thought about changing places with it.',
    right: 'It’s straight. So that’s what the time is. Oh no.',
    taped: 'He’s taped it to a book. So now it’s a clock, and something to read. I’m up on the deal.',
  },
  'fridge-pull': {
    name: 'the handle off Dev’s fridge',
    brings: 'It’s the handle off my fridge. I’ve been opening it with a spoon. A different spoon each time.',
    sign: 'It’s in two. The edges are rough, and the halves would fit.',
    clue: 'It gets pulled at four in the morning, by somebody who can’t see. That’s me. I’m the somebody.',
    right: 'Milk, whenever I want. I might stay up for it. I’m already up. I might enjoy it.',
    taped: 'If I open it slowly the tape goes eeeee. That’s all right. It’s company.',
  },
  // Mrs Lall
  'chess-queen': {
    name: 'Mrs Lall’s white queen',
    brings: 'My white queen has lost her crown. She has been playing as a bishop, and she resents it.',
    sign: 'She’s as good as new, right up to the gap where her crown was.',
    clue: 'She lives in a drawer, and comes out on Sundays. One plays against oneself. One is losing.',
    right: 'Your Majesty. There. The bishops have gone very quiet.',
    taped: 'A crown of tape. I have seen worse at a coronation. I shall not say which.',
  },
  'gnome-hat': {
    name: 'the hat off Mrs Lall’s gnome',
    brings: 'It is not a gnome. He is a gentleman who gardens. That is his hat.',
    sign: 'The point’s sagged right over, and there’s a drip on the brim that’s gone hard.',
    clue: 'He stands outside all summer, facing south. I have asked him to come in. He is stubborn.',
    right: 'He will be insufferable. Thank you. He will be absolutely insufferable.',
    taped: 'Tape is a sort of hat. I shall turn him round, so that one sees his good side.',
  },
  'blind-acorn': {
    name: 'the acorn off Mrs Lall’s blind',
    brings: 'It is the acorn from the cord of a blind. One does not like to make a fuss about an acorn.',
    sign: 'It’s in two, with rough edges, and the halves would still make an acorn.',
    clue: 'It is pulled once each evening, at nine. I may have been thinking of my brother-in-law.',
    right: 'That is a better acorn than the acorn. I shall pull it tonight, and think of somebody nicer.',
    taped: 'It has been taped. One will draw one’s blind, and nobody need know what one is holding.',
  },
  // Sunita
  'pepper-mill': {
    name: 'the middle of Sunita’s pepper mill',
    brings: 'It’s the middle of my pepper mill, love. You turn it and turn it, and all you get is exercise.',
    sign: 'At one end the ridges have gone round and smooth. You could suck it like a mint.',
    clue: 'It grinds pepper for the whole café, love. There’s a gentleman has it on his cake.',
    right: 'Look at that, it’s snowing pepper! Bless you, love. And bless you again, that’s the pepper.',
    taped: 'It’s more tape than mill, love. I’ll put the pepper in a saucer and say it’s French.',
  },
  'pan-handle': {
    name: 'the handle off Sunita’s jam pan',
    brings: 'It’s the handle off my jam pan, love. As you can see, it’s having a lie down.',
    sign: 'It’s sagged right over, and there’s a drip at the end of it.',
    clue: 'It was full of boiling jam, love. It spat at me. I said a word. I think it said it back.',
    right: 'Now that’s a handle. It’ll be strawberry, and you’re having the first jar.',
    taped: 'He’s taped it, love. I’ll do a cold jam. I expect there’s such a thing.',
  },
}

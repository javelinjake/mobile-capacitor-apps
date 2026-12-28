/**
 * What the ten of them on the high street and along the quay might say to you on the Longest Night. Each of them says one
 * thing, and only ever something that is true: `games/longest-night` looks in the save for which of these are.
 */

export interface ToYou {
  /** What you answered in a side quest: by the quest, and then by the answer. */
  chose: Record<string, Record<string, string>>
  /** Something of theirs that you mended, however it came out. */
  mended: Record<string, string>
  /** Something of theirs that went in neatly. `it` is “the lid”. */
  neat: (it: string) => string
  /** You have given them something. */
  present: string
  /** True whatever you have done, or have not. One for this year, and one for the next. */
  kind: readonly [string, string]
}

export const bex: ToYou = {
  chose: {
    postcards: {
      'in-order': 'You put Nan’s postcards in order. I only read one a night. I don’t want to find out how it ends.',
      'on-the-wall': 'You put Nan’s postcards all over the wall. I say good night to it. To a wall! I never miss.',
    },
  },
  mended: {
    'gate-handle': 'You did our gate before anything else. I stood there going in and out of it, once you’d gone.',
    'lighthouse-door-handle': 'You made the handle for that door, up at the light. I’d stood outside it such a lot of times.',
    'shelf-pegs': 'You put my shelf up. There are eleven mugs on it. I keep buying mugs. I’m expecting people, I think.',
  },
  neat: it => `I’ve looked and looked at ${it}, and I can’t find where you started. I’ve had people in to look.`,
  present: 'What you gave me’s by my bed. I told Dev it was to stand the lamp on. There’s no lamp on it.',
  kind: [
    'I never go to sleep until I’ve heard you come in, you know. You always do it so quietly. I always hear.',
    'I used to put two mugs out and only use the one. I’d forgotten about that, until just now.',
  ],
}

export const len: ToYou = {
  chose: {
    'last-ticket': {
      tram: 'You put a tram on those tickets. I’ve one in my top pocket. I’m in it. You can see my elbow.',
      lighthouse: 'You put her lighthouse on those tickets. She keeps hers in her glove. She thinks I don’t know.',
    },
  },
  mended: {
    'tram-lever': 'Every stop I’ve made since you came, I’ve had your lever in my hand. It’s never let me down. Not that I’d say.',
    'radio-knob': 'You did Dad’s radio. I turn it off with the knob now. I’d been waiting for it to finish, since 1994.',
  },
  neat: it => `I had a proper look at ${it}, when you’d gone. Dad would’ve said “hm”. You never heard him say “hm”.`,
  present: 'That thing you gave me rides up front with me. It’s had eleven waves this week. I’ve had nine.',
  kind: [
    'You stop at the kerb and look both ways, even when I’m stood here not driving. I’ve noticed that. Nobody does.',
    'You’ve never once asked me if we’re nearly there. That’s all I’ve got. It’s a lot, from me.',
  ],
}

export const pat: ToYou = {
  chose: {
    'swap-shelf': {
      'post-office': 'Fourteen books have gone off that shelf of yours, and nineteen have come back. I’ve counted it twice.',
      'gate': 'You put that shelf up by the beans, and there’s a marrow who’s heard four novels. She’s ever so calm.',
    },
  },
  mended: {
    'letterbox-flap': 'You mended my flap. I post things to myself now, some nights, only to hear it shut. Don’t tell the van.',
    'parcel-scale-feet': 'You did the feet on my scales, so now they tell the truth. I’ve had to stop weighing the cat.',
  },
  neat: it => `I had ${it} out on the counter first, for a good look. Not one mark. I’m not nosy. I’ve a good lamp.`,
  present: 'I’ve told everybody what you gave me. Then I told them it was a secret. It got round beautifully.',
  kind: [
    'You’ve never once asked me what’s in somebody else’s parcel. I keep thinking today’s the day. I’d tell you.',
    'I’ve never heard anything about you that wasn’t nice, and I hear everything. I’ve been a bit put out.',
  ],
}

export const wren: ToYou = {
  chose: {
    'second-tune': {
      wren: 'You said Mrs Lall should teach me! I can do it with both hands now! I can do it with ONE hand and a bun!',
      street: 'You said she should play it out of the window. I dance to it every day at four. Even in lessons.',
    },
    'the-sledge': {
      fast: 'You made it a FAST one! I went past our house so quick that Marta was big, and then she was tiny!',
      steers: 'You made it so it goes round things! I go round the same lamp post every time. I’ve called him Geoffrey.',
    },
  },
  mended: {
    'missing-f': 'I say good night to the F. The other letters don’t get one. The other letters never went anywhere.',
    'star-map-pins': 'You made the pins for my map. One of them’s a star that isn’t there. I put it in for you.',
    'scarecrow-hand': 'You gave him a hand, so I shake it when I go past. He’s never once let go first. He’s very polite.',
  },
  neat: it => `I looked at ${it} with the magnifying glass, and I couldn’t find ONE mistake. And I was allowed ages.`,
  present: 'I’ve put your present in with my best things. It’s that, and a conker, and a tooth. It isn’t my tooth.',
  kind: [
    'When I wave, you wave back. Even when your hands are full. You do it with your elbow. I do that now.',
    'I’ve done a drawing of everybody, and you’re next to the cat. That’s the best place. I had to move Fitz.',
  ],
}

export const marta: ToYou = {
  chose: {
    'the-sledge': {
      fast: 'You asked us if it should be a fast one. I said I’d stand at the bottom. I steer it now. With my face.',
      steers: 'You made that sledge steer, so she came home round the corner on her own. I only watched from two windows.',
    },
  },
  mended: {
    'digger-wheel': 'It was one wheel, on one digger. That was the first night I sat down since I got here. I do remember it.',
  },
  neat: it => `You did ${it} so nicely that I told Wren they come like that from the shop. She said, “No. LOOK.”`,
  present: 'I’ve put what you gave me up high, where nobody can dig with it. I get it down when she’s asleep.',
  kind: [
    'You always crouch down when you’re talking to her. I’ve never seen you decide to. You just get shorter.',
    'I only came for a summer. I went to get my scarf out of the bag I’ve still got packed. It’s nearly empty.',
  ],
}

export const dev: ToYou = {
  chose: {
    'missing-knight': {
      copy: 'You made that knight a twin, so I’ve turned them to face each other. I haven’t won since. I don’t want to.',
      cat: 'You made my knight a cat. He’s taken four bishops and a biscuit. I’ve never been so proud of a horse.',
    },
    'dark-stop': {
      bench: 'You put a light over that bench. I’ve missed nine buses. I’m on the last chapter. I can’t recommend it enough.',
      path: 'You lit the path, so I can see my own feet all the way home. They’re always nearer than I think.',
    },
  },
  mended: {
    'washing-machine-foot': 'You mended my washing machine, and it’s stayed where it is. I still say good morning to the hall. In case.',
  },
  neat: it => `I went to bed, and then I got up again to look at ${it}. That’s how good. It’s why I’m tired. Well.`,
  present: 'I’ve got your present on the windowsill, so it’s the last thing I see at night. In the morning, that is.',
  kind: [
    'You always say good morning to me as if it is one. It’s generally the middle of my night. I like yours better.',
    'This is my sort of night. It goes on for ages, and everybody’s up. It’s like having you all round to mine.',
  ],
}

export const lall: ToYou = {
  chose: {
    'second-tune': {
      street: 'You told me to open the window and play. I had been told the opposite for sixty years. I prefer yours.',
      wren: 'You told me to teach her. She is loud, and there is jam on my music box. I should like to thank you.',
    },
  },
  mended: {
    'music-box-key': 'You wound that box for me when I could not. One was only ever going to play it once a year. It is now daily.',
  },
  neat: it => `I have examined ${it} under the good lamp. One’s teacher would have said “adequate”, and then wept.`,
  present: 'Your present is on the mantelpiece, in the middle. Nothing goes in the middle. I have moved the Queen.',
  kind: [
    'You take your shoes off at my door, and I have never asked you to. One notices who does.',
    'I hear you on the stairs. You go up in four-four time, and you come down in three. I look forward to it.',
  ],
}

export const sunita: ToYou = {
  chose: {
    'wobbly-table': {
      level: 'You put a foot on that table, and nobody’s worn their soup since. I’ve had to stop doing the free vests.',
      tall: 'You gave me the tallest table in the county, love. Mr Cole had to be helped down. He’s booked it for Friday.',
    },
    'biscuit-cutter': {
      cat: 'You made me that cutter, love. I’ve done a big tin of cats for tonight. The cat’s been round to check.',
      tram: 'You made me that cutter, love. I’ve done a big tin of trams for tonight. Len’s directing them.',
    },
  },
  mended: {
    'cup-hooks': 'You did my twelve hooks. I’d been drinking out of the jug, love, and telling people it was French.',
    'canteen-urn-tap': 'You got Mum’s urn going. I stood by it a good long while, that first night. It was only making tea.',
  },
  neat: it => `I show people ${it}, love. I say, “Go on, find the join.” I’ve had a man here an hour. He had two scones.`,
  present: 'I’ve got your present by the till, and I’ve been asked how much it is. I said there isn’t enough money, love.',
  kind: [
    'You bring your cup back to the counter, love. Every time. You’ve no idea what that does for a person.',
    'I always cut one slice too many, love. Then you walk past, and it turns out I’d cut it right.',
  ],
}

export const noor: ToYou = {
  chose: {
    'icy-steps': {
      waves: 'You put waves on the steps, and nobody’s slipped. I’ve had to invent a form for things that didn’t happen.',
      fish: 'You put fish on the steps. I’ve been down them every morning. I say hello to all six. It’s in the rota.',
    },
  },
  mended: {
    'tide-clock-hand': 'You mended the tide clock. I’ve not been surprised by the sea since. I’d thought I might miss it. No.',
    'lantern-clips': 'You did twenty lanterns, so I could undo one signature. I’ve never told you what that was worth. A lot.',
    'crane-switch': 'You did the crane’s switch. The crate it was holding was full of forms. I’ve answered them. It took a month.',
  },
  neat: it => `I inspected ${it}. There’s a box for “Defects”. I’ve written “None”, and I’ve drawn a small flower.`,
  present: 'I’ve filed your present under “P”. Then I took it out again, and put it on my desk. That isn’t procedure.',
  kind: [
    'You’ve walked down this quay on the left every single day. There’s no rule. I’ve been so happy about it.',
    'I counted everybody in tonight, and there was one more than on the list. It was me. I’m usually working.',
  ],
}

export const mags: ToYou = {
  chose: {
    'the-bottle': {
      send: 'We sent that bottle back out, YOU and me! It’ll be in PORTUGAL by now! With a drawing of a CAT in it!',
      keep: 'You said to KEEP that bottle! Best shipmate I ever had! Never been sick ONCE! I read it the forecast!',
    },
  },
  mended: {
    'hatch-catch': 'You did my HATCH! Not a drop in since! I’ve had to start WASHING! It’s been a terrible shock to everybody!',
    'fog-bell-pad': 'You gave that bell its BONG back! I’ve followed that bong home in fog you could have SAT on!',
    'net-floats': 'You did my FLOATS! The crab’s moved to the WALL! He’s got a view now! He sends his REGARDS! I expect!',
  },
  neat: it => `I’ve been over ${it} with a TORCH! Not a FAULT! I’d go round the HORN on work like that! I would! TWICE!`,
  present: 'What you gave me’s nailed up in the WHEELHOUSE! It’s been through two GALES! It never said a WORD!',
  kind: [
    'You WAVE when I go out! You think I can’t see! I’ve got a TELESCOPE! I look for you, every time!',
    'You’ve got good sea LEGS, you have! Never seen you on a BOAT! I can tell by how you do KERBS!',
  ],
}

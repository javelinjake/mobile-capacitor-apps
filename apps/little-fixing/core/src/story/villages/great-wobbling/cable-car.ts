import type { Line } from '../../types'
import type { When } from '../../when'
import { tell, voice } from '../../say'
import { after, before, seen } from '../../when'

const morwenna = voice('Morwenna')

/** Something Morwenna says as you get in. Once each, first things first. `way` is only going up, or only coming down. */
interface Chatter { id: string, way?: 'up' | 'down', when?: When, says: Line[] }

export const chatter: Chatter[] = [
  {
    id: 'cable-first',
    when: before('cable-car-strap'),
    says: [
      morwenna('Mind the gap. It’s a long one. Don’t look at it, and it won’t look at you.'),
      morwenna('The wind tips us a bit. When it does, step to the high side. We go quicker level. Hmm hmm hmm.'),
    ],
  },
  { id: 'cable-strap', when: after('cable-car-strap'), says: [morwenna('There’s your strap. Hold on to that, and you needn’t do a thing. Nobody has to dance any more.')] },
  { id: 'cable-smooth', when: after('cable-car'), says: [morwenna('One go, all the way. I put a cup of tea on the floor this morning, to see. I’ve just drunk it.')] },
  { id: 'cable-hum', when: before('stilt-braces'), says: [morwenna('I don’t hum because it’s swaying. I hum, and it sways. They’re two different things.')] },
  { id: 'cable-half', when: before('cable-car'), says: [morwenna('We stop for a moment, half way. It isn’t a fault. It’s a view. It’s the same view every time.')] },
  { id: 'cable-twins', when: seen('the-view'), says: [morwenna('Stan and Dot were up again last night. They each told me that it was for the other one.')] },
  { id: 'cable-still', way: 'down', when: seen('great-wobbling-mended'), says: [morwenna('It’s odd, getting off at the bottom now. The deck used to come up and meet you.')] },
  { id: 'cable-down', way: 'down', says: [morwenna('It always feels quicker going down. It’s the same rope. I think that it can smell the cocoa.')] },
  { id: 'cable-birds', way: 'up', says: [morwenna('That bird up there gets in sometimes, and rides down. It walks out of the door like a person.')] },
]

/** You got off with hardly a sway in it. */
export const afterwards = { id: 'cable-level', says: [morwenna('I didn’t have to hum once, the way you stood. I did hum. But I didn’t have to.')] }

/** Morwenna is having lunch, or seeing to the winch. */
export const nobodyDriving = { id: 'cable-lever', says: [tell('There’s nobody in the cable car. There’s a lever, and a note on it: “Pull me. I know the way.”')] }

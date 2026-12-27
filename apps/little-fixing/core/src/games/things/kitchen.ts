import type { Thing } from './types'

/** From people’s kitchens: the toaster, the whisk and the bread bin. */

export const toaster: Thing = {
  id: 'toaster',
  name: 'the toaster',
  note: 'It only does one side.',
  trick: 'a screw under a sticker',
  design: 'toast-rack',
  makes: 'a toast rack',
  pieces: [
    { id: 'sticker', kind: 'bit', name: 'the sticker', at: [52, 20, 32, 16], says: ['“Nothing in here for you,” says the sticker. There’s a screw under it.'] },
    { id: 'screw-left', kind: 'screw', name: 'the left screw', at: [14, 14, 12, 12], says: ['Out it comes. Righty tighty, lefty loosey. Somebody’s aunt worked that out.'] },
    { id: 'screw-right', kind: 'screw', name: 'the right screw', at: [62, 22, 12, 12], says: ['That’s the one they didn’t want you to know about.'] },
    { id: 'cover', kind: 'panel', name: 'the cover', at: [8, 8, 84, 38], says: ['The cover slides off. It smells of Sunday.'] },
    { id: 'tray', kind: 'panel', name: 'the crumb tray', at: [14, 52, 72, 18], says: ['The crumb tray. There’s enough in it for another loaf.'] },
    { id: 'toast', kind: 'bit', name: 'the toast', at: [22, 12, 36, 32], says: ['There’s a slice still in it, from some time ago. It’s done.'] },
  ],
  failed: { name: 'the lever', at: [38, 20, 30, 15], how: 'melted', why: 'It had been standing next to the hot bit for eleven years. It never said a word.' },
}

export const whisk: Thing = {
  id: 'electric-whisk',
  name: 'the electric whisk',
  note: 'One goes round. The other one watches.',
  trick: 'two that only come out together',
  design: 'tea-spoon',
  makes: 'a tea spoon',
  pieces: [
    { id: 'beater-left', kind: 'clip', name: 'the top beater', at: [2, 16, 38, 18], with: 'beater-right', says: ['The beaters come out together, holding on to each other. There’s still some cake on them.'] },
    { id: 'beater-right', kind: 'clip', name: 'the bottom beater', at: [2, 46, 38, 18], with: 'beater-left', says: ['The beaters come out together, holding on to each other. There’s still some cake on them.'] },
    { id: 'screw-top', kind: 'screw', name: 'the top screw', at: [50, 18, 12, 12], says: ['One screw. There’s icing in the slot.'] },
    { id: 'screw-bottom', kind: 'screw', name: 'the bottom screw', at: [78, 50, 12, 12], says: ['A screw, done up by somebody who was holding a bowl at the time.'] },
    { id: 'cover', kind: 'panel', name: 'the cover', at: [34, 12, 62, 56], says: ['The cover. There’s flour all the way through it, like snow in a glass ball.'] },
    { id: 'cable', kind: 'wire', name: 'the cable', at: [80, 28, 18, 24], says: ['The cable’s been wound round something, twice, by somebody in a hurry.'] },
    { id: 'motor', kind: 'bit', name: 'the motor', at: [62, 26, 28, 28], says: ['The motor. It’s in perfect order, and would like that written down.'] },
    { id: 'cog', kind: 'gear', name: 'the good gear', at: [38, 18, 24, 24], says: ['This gear’s fine. Every tooth is as sharp as the day it was made.'] },
  ],
  failed: { name: 'the other gear', at: [38, 38, 26, 26], how: 'worn', why: 'Nineteen years of birthday cakes, all of them stirred by the same gear.' },
}

export const breadBin: Thing = {
  id: 'bread-bin',
  name: 'the bread bin',
  note: 'It opens by itself. Mostly at night.',
  trick: 'a knob that is only for show, and slats from the far end',
  design: 'biscuit-tin-lock',
  makes: 'a lock for a biscuit tin',
  pieces: [
    { id: 'knob', kind: 'screw', name: 'the knob', at: [44, 48, 12, 12], says: ['The knob unscrews. It was the only thing holding on to nothing at all.'] },
    { id: 'slat-1', kind: 'panel', name: 'the first slat', at: [10, 8, 80, 16], says: ['The first slat slides out of its groove. It has “1” on it, for whoever did this last.'] },
    { id: 'slat-2', kind: 'panel', name: 'the second slat', at: [10, 20, 80, 16], says: ['The second has “2” on it, in pencil. This one was built with love.'] },
    { id: 'slat-3', kind: 'panel', name: 'the third slat', at: [10, 32, 80, 16], says: ['The third has “3” on it. And, smaller, “nearly there”.'] },
    { id: 'slat-4', kind: 'panel', name: 'the last slat', at: [10, 44, 80, 20], says: ['The last one has “4” on it. And, smaller, “lunch”.'] },
    { id: 'bun', kind: 'bit', name: 'the bun', at: [22, 16, 32, 26], says: ['A bun. It’s been in there so long that it isn’t food now. It’s a stone with a currant in.'] },
    { id: 'board', kind: 'panel', name: 'the board', at: [16, 12, 68, 52], says: ['The board. Somebody’s carved BREAD in it, to be on the safe side.'] },
  ],
  failed: { name: 'the catch', at: [38, 32, 26, 18], how: 'melted', why: 'Somebody once stood it on the hob. Only for a minute, and only the once.' },
}

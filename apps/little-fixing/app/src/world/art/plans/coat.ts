import { box, dyed, outlined, picture, shade } from '../paint'

/** The tram’s new coat. She is painted as she always was, and the paint is swapped for the blue in Len’s photograph. */
const BLUE = '#2F63B8'

const BELOW = [['#2B8C6E', BLUE], ['#4DB592', '#6FA0EA'], ['#1E6653', '#234A8C']] as const
/** Only colours nothing else on her is painted in: Len is in the doorway, and he is not to come out blue. */
const ABOVE = [['#D9CCB4', '#4A7FD0'], ['#E2CFAA', '#C9DCF5']] as const
const COATS = { half: new Map<string, string>(BELOW), done: new Map<string, string>([...BELOW, ...ABOVE]) }

/** The bottom of her first, because that is as high as anybody could reach. */
export const inHerCoat = (coat: 'half' | 'done', paint: () => HTMLCanvasElement) => dyed(COATS[coat], paint)

/** Tins of it on a sheet, 22 by 16. More of them are empty as it goes on. */
export function paintTins(look: 'pegs' | 'half') {
  return picture(24, 17, (brush) => {
    shade(brush, 0, 12, 24, 5, 0.18)
    box(brush, '#FFF8EA', 1, 11, 21, 4)
    for (const [index, [x, y]] of ([[2, 4], [12, 2], [8, 7]] as const).entries()) {
      const isOpen = look === 'half' ? index !== 1 : index === 2
      outlined(brush, '#C9CED8', x, y, 9, 9)
      box(brush, BLUE, x + 1, y + 4, 7, 3)
      box(brush, isOpen ? BLUE : '#EEF2F6', x + 1, y + 1, 7, 2)
    }
    if (look === 'half')
      outlined(brush, '#D69A5E', 1, 1, 9, 3)
  })
}

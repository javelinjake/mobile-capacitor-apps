import { box, CORAL, outlined, picture, scatter, shade } from '../paint'

/** The board in the post office, on an easel, 32 by 42, with twelve plans pinned to it. Each gets a green tick once it is up. */
const PAPERS = ['#FFFDF4', '#D3EEF6', '#FFF3C4', '#FBC9DB']

export function paintPlansBoard(ticked: number) {
  return picture(34, 44, (brush) => {
    shade(brush, 2, 39, 30, 5)
    for (const leg of [4, 25])
      outlined(brush, '#8A5A3C', leg, 26, 4, 17)
    outlined(brush, '#A2683A', 0, 2, 33, 31)
    outlined(brush, '#D69A5E', 2, 7, 29, 24)
    outlined(brush, '#FFF3DC', 5, 0, 23, 8)
    box(brush, CORAL, 8, 3, 17, 1)
    box(brush, CORAL, 8, 5, 11, 1)
    for (let index = 0; index < 12; index++) {
      const x = 4 + (index % 4) * 7 - (index % 4 === 3 ? 1 : 0)
      const y = 9 + Math.floor(index / 4) * 7 + Math.floor(scatter(index, 3, 71) * 2)
      box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y + 1, 5, 6)
      box(brush, PAPERS[index % 4]!, x, y, 5, 6)
      if (index < ticked) {
        box(brush, '#2F8A57', x + 1, y + 3, 1, 2)
        box(brush, '#2F8A57', x + 2, y + 4, 1, 1)
        box(brush, '#2F8A57', x + 3, y + 1, 1, 3)
      }
      else {
        box(brush, '#4F8FCB', x + 1, y + 2, 3, 1)
        box(brush, '#4F8FCB', x + 1, y + 4, 2, 1)
      }
    }
  })
}

import { PLUM } from '../paint'

/**
 * How to read an icon. It is 12 rows of 12 letters, and each letter is a pixel of the colour below.
 *
 * A dot is clear and an `o` is a hole right through. The plum outline all round is added when the icon is painted, so
 * a dot beside a colour comes out plum. `K` is only for the dark places the outline would not reach.
 *
 * Light comes from the top left, so a family of colours runs from the lit side to the shaded side.
 */
export const INK: Record<string, string> = {
  K: PLUM,

  // Coral, orange and pink
  P: '#F78E7C',
  R: '#E8604E',
  r: '#B23F3A',
  F: '#FFA765',
  O: '#E8641C',
  k: '#F6A8C6',

  // Cream, and white with green in it
  W: '#FFF3DC',
  w: '#D8C9AC',
  E: '#F6E7C8',
  X: '#EAF6E8',
  x: '#B8D8B4',

  // Yellows: amber, honey, toy yellow and straw
  A: '#FFE09A',
  Y: '#F2B53A',
  y: '#C98622',
  J: '#F2C53A',
  j: '#C9942A',
  H: '#FFD34D',
  h: '#8A661A',
  a: '#EBCB7A',
  f: '#B98F3E',

  // Card, wood and clay
  i: '#E2B07A',
  Z: '#A2683A',
  z: '#8A5A3C',
  m: '#5B3726',
  p: '#C46A50',

  // Greens
  L: '#7FD48E',
  G: '#48B06E',
  g: '#2F8A57',
  M: '#48D29A',
  T: '#48BDAA',
  t: '#2B8C7E',

  // Blues: glass, sea and toy blue
  I: '#D3EEF6',
  S: '#9FD3E6',
  s: '#6FA9C9',
  B: '#4F8FCB',
  b: '#33456E',
  Q: '#A9B9F8',
  u: '#7F97F2',
  U: '#4B6BE0',
  q: '#26389A',

  // Lilac, steel and black
  V: '#C6C2E6',
  v: '#8B83B0',
  D: '#7D74A8',
  d: '#5A5280',
  e: '#4A4270',
  C: '#D9E2E8',
  c: '#A9B4C0',
  N: '#2B3036',
  n: '#1E1A2E',
}

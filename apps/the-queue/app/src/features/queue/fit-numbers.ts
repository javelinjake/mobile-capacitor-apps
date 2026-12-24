/** Sizes for the three numbers at the top, in rem, from the usual one down. */
const SIZES = [1.5625, 1.375, 1.1875, 1.0625, 0.9375]
/** How wide the card is inside, without the gaps between the three. In rem, on the narrowest phone it's made for. */
const ROOM = 16.5

/** Roughly how wide some black Overpass is, in ems. */
export function widthInEms(text: string): number {
  return [...text].reduce((sum, letter) => sum + (/[,. /]/.test(letter) ? 0.28 : letter === 'm' ? 0.86 : 0.57), 0)
}

/** The biggest size the three numbers fit at, in rem. */
export function sizeFor(numbers: string[]): number {
  const width = numbers.reduce((sum, number) => sum + widthInEms(number), 0)
  return SIZES.find(size => size * width <= ROOM) ?? SIZES.at(-1)!
}

/** Heads several people share, and the skin, by letter: `H` hair, `h` its light, `T` a hat, `t` its band, `S` skin, `s` its shadow, `P` a cheek. */

export const ROUND_BACK = [
  '..KKKKKKKKKK..',
  '.KHHHHHHHHHHK.',
  'KHHhhhhHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  '.KHHHHHHHHHHK.',
]

export const ROUND_FRONT = [
  '..KKKKKKKKKK..',
  '.KHHHHHHHHHHK.',
  'KHHhhhhHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHSSSSSSSSSSHK',
  'KHSSESSSSESSHK',
  'KHSSESSSSESSHK',
  'KHSPSSSSSSPSHK',
  'KHsSSSSSSSSsHK',
  '.KHSSSSSSSSHK.',
]

export const ROUND_SIDE = [
  '..KKKKKKKKKK..',
  '.KHHHHHHHHHHK.',
  'KHHhhhhHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHHHHHHHHK',
  'KHHHHHSSSSSSSK',
  'KHHHHHSSSSESSK',
  'KHHHHHSSSSESSK',
  'KHHHHHSSSPSSSK',
  'KHHHHHsSSSSSSK',
  '.KHHHHHSSSSSK.',
]

export const CAP_FRONT = [
  '..KKKKKKKKKK..',
  '.KTTTTTTTTTTK.',
  '.KTTTTTTTTTTK.',
  'KTTTTTTTTTTTTK',
  'KTTTTTTTTTTTTK',
  'KHttttttttttHK',
  'KHSSSSSSSSSSHK',
  'KHSSESSSSESSHK',
  'KHSSESSSSESSHK',
  'KHSPSSSSSSPSHK',
  'KHsSSSSSSSSsHK',
  '.KHSSSSSSSSHK.',
]

export const CAP_BACK = [
  ...CAP_FRONT.slice(0, 5),
  ...Array.from({ length: 6 }, () => 'KHHHHHHHHHHHHK'),
  '.KHHHHHHHHHHK.',
]

/** One pixel narrower than the others, so its peak has somewhere to stick out. */
export const CAP_SIDE = [
  '..KKKKKKKKK...',
  '.KTTTTTTTTTK..',
  '.KTTTTTTTTTK..',
  'KTTTTTTTTTTTK.',
  'KTTTTTTTTTTTK.',
  'KHHHHHHttttttK',
  'KHHHHHSSSSSSK.',
  'KHHHHHSSSESSK.',
  'KHHHHHSSSESSK.',
  'KHHHHHSSPSSSK.',
  'KHHHHHsSSSSSK.',
  '.KHHHHHSSSSK..',
]

/** The same head with some rows drawn differently. */
export function withRows(head: string[], rows: Record<number, string>): string[] {
  return head.map((row, index) => rows[index] ?? row)
}

export const FAIR = { S: '#F0B898', s: '#CF8A70', P: '#E0806C' }
export const TAN = { S: '#C98A62', s: '#A06640', P: '#C46B51' }
export const BROWN = { S: '#8E5A3C', s: '#6D3E28', P: '#A7643F' }

import type { LookId, Relative } from '@ld/mother-dough-core'

/** Where this player's own piece comes from: a friend's link, or the shelf. */
export const ME = { parent: 'priyas', shelf: 'grandma-rye' } as const

/**
 * A pretend family for tests and playtests: forty living, four generations deep, going back to Moira. A line each:
 * name, whose piece it was, town, days old, what he wears, and an x if nobody has fed him for a fortnight.
 */
const FAMILY = `
Sir Loaf-a-Lot|moira|york|97|red|
Doughbi-Wan|moira|bristol|96|green|
Mavis|moira||94|blue|x
Grandma Rye|sir-loaf-a-lot|leeds|90|paper|
The Blob|sir-loaf-a-lot||88|blue|
Beyoncrust|doughbi-wan|cardiff|87|mustard|
Clive|doughbi-wan|bristol|85|blue|x
Tiny Tim|mavis|norwich|84|red|
Yeast Mode|grandma-rye|hull|80|sock|
Crumbledore|grandma-rye|inverness|78|tin|
Bun Solo|grandma-rye||77|blue|
Notorious DOUGH|the-blob|manchester|74|blackout|
Margaret|the-blob|manchester|73|blue|
Loafy|beyoncrust|cardiff|71|green|
Sticky Vicky|beyoncrust||70|red|x
Bob|tiny-tim|norwich|66|bobble|
Bubbles|crumbledore|hull|61|green|
Priya’s|crumbledore|romsey|59|blue|
Rise-ey|crumbledore||57|blue|
Fermentia|yeast-mode|hull|56|sky|
Breadward|yeast-mode||55|red|
Lumpy|bun-solo|leeds|52|blue|x
Jeff|bun-solo|leeds|50|shower|
Glutina|notorious-dough|manchester|49|picnic|
Phil|margaret|manchester|47|blue|
Doughreen|margaret||46|red|x
Toastie|loafy|cardiff|44|blue|
Ada|loafy|bristol|42|teapot|
Bubble Bob|bob|norwich|40|mustard|
Proof|bob||38|blue|
Elvis Breadsley|bubbles|hull|33|blackout|
Mr Kneads|bubbles||31|blue|
Stodge|priyas|romsey|24|paper|
Pippa|rise-ey||29|green|
Big Al|fermentia|hull|28|blue|
Nan|breadward|york|26|bobble|
Wobbles|jeff|leeds|22|blue|
Crusty|jeff||21|red|
Goo|glutina|manchester|19|blue|
Dave|phil|manchester|17|clip|
Steve|phil||16|blue|
Yolanda|toastie|cardiff|13|red|
Bap|bubble-bob|norwich|11|blue|
Barm|ada|bristol|9|blue|
Teacake|elvis-breadsley|hull|6|blue|
`

const idFrom = (name: string) => name.toLowerCase().replaceAll('’', '').replaceAll(' ', '-')

type PretendRelative = Omit<Relative, 'born' | 'isMine'> & { daysOld: number }

const MOIRA: PretendRelative = { id: 'moira', parent: null, generation: 0, founder: 'moira', name: 'Old Faithful', town: 'leeds', daysOld: 120, look: 'green', living: false }

/** Called, not worked out on loading: a live build then has no reason to carry any of them. */
export function readMoiras(): readonly PretendRelative[] {
  const found = [MOIRA]
  for (const line of FAMILY.trim().split('\n')) {
    const [name, parent, town, days, look, isGone] = line.split('|') as [string, string, string, string, LookId, string]
    const { generation } = found.find(({ id }) => id === parent)!
    found.push({ id: idFrom(name), parent, generation: generation + 1, name, town: town || null, daysOld: Number(days), look, living: isGone === '' })
  }
  return found
}

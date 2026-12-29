import type { ThingKey } from '@ld/flea-market-core'
import emptyBox from '@/assets/things/box.svg?url&no-inline'

const FILES = import.meta.glob<string>('../../assets/things/*.svg', { eager: true, query: '?url&no-inline', import: 'default' })

export const pictureOf = (key: ThingKey) => FILES[`../../assets/things/${key}.svg`]!

/** In every space that hasn’t been swept clear yet. */
export const BOX = emptyBox
export const ALL_THINGS = Object.values(FILES)

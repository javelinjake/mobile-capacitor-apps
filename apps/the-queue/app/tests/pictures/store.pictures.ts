import { fileURLToPath } from 'node:url'
import { test } from '@playwright/test'
import { goTo, queueAt } from './take'

const STORE = fileURLToPath(new URL('../../store/', import.meta.url))

/** The size each store asks for: 1320 x 2868 for a 6.9-inch iPhone, and 1080 x 1920 for Google Play. */
const PHONES = [
  { store: 'app-store', viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, insets: '--safe-top: 3.5rem !important; --safe-bottom: 2rem !important' },
  { store: 'google-play', viewport: { width: 405, height: 720 }, deviceScaleFactor: 1080 / 405, insets: '' },
]

/** The start, the bypass, a rumour and where it goes. Never the ending. */
const PICTURES: { name: string, path?: string, save: Parameters<typeof goTo>[2] }[] = [
  { name: '1-the-start', save: { step: 'start' } },
  { name: '2-the-bypass', save: { queue: queueAt(3, 24_102, { money: 84_000, bought: ['urn', 'rope', 'hi-vis', 'biscuits', 'sign', 'kettle', 'uncle', 'bacon-rolls', 'tickets'], rumours: ['bus', 'cheese'] }) } },
  { name: '3-a-rumour', path: '/rumour', save: { queue: queueAt(2, 2800, { rumours: ['bus'] }) } },
  { name: '4-where-it-goes', path: '/where', save: { queue: queueAt(3, 24_102, { rumours: ['bus', 'cheese'] }) } },
]

for (const { store, viewport, deviceScaleFactor, insets } of PHONES) {
  test.describe(store, () => {
    test.use({ viewport, deviceScaleFactor })
    for (const { name, path = '/', save } of PICTURES) {
      test(name, async ({ page }) => {
        await goTo(page, path, save)
        await page.addStyleTag({ content: `:root { ${insets} }` })
        await page.waitForTimeout(300)
        await page.screenshot({ path: `${STORE}${store}/${name}.png` })
      })
    }
  })
}

// Football's artwork: the shared logo with football's ball and accent. `pnpm --filter @ld/app-undisclosed-fee brand:build`.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
// By path: this folder is not a package, so it cannot name one.
import { buildEditionBrand } from '../client/brand/build'
import { appMeta } from '../app/app.meta'

const here = path.dirname(fileURLToPath(import.meta.url))

const written = await buildEditionBrand({ sport: 'football', name: appMeta.name, backgroundColor: appMeta.backgroundColor, appDir: path.resolve(here, '../app'), brandDir: here })
console.log(`Wrote ${written.length} brand files.`)

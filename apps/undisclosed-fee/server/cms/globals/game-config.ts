// architecture: public-data
// Every number the game runs on. Validated by the same rules the game uses; each save bumps `version`.
import type { GlobalConfig } from 'payload'
import { adminOnly } from '@ld/backend'
import { parseConfig } from '@ld/undisclosed-fee-core'
import { APIError } from 'payload'
import { edition } from '../edition'

export const gameConfigGlobal: GlobalConfig = {
  slug: 'game-config',
  access: { read: () => true, update: adminOnly },
  fields: [
    {
      name: 'config',
      type: 'json',
      admin: { description: 'Leave empty to use the built-in defaults. Invalid values are refused on save.' },
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (data.config === null || data.config === undefined)
          return data
        let parsed
        try {
          parsed = parseConfig(data.config, edition())
        }
        catch (error) {
          throw new APIError(`The game config is not valid: ${error instanceof Error ? error.message : String(error)}`, 400)
        }
        const previous = (originalDoc?.config as { version?: number } | null | undefined)?.version ?? edition().config.version
        return { ...data, config: { ...parsed, version: previous + 1 } }
      },
    ],
  },
}

import { isNativePlatform } from '@ld/native'
import { appMeta } from '../../app.meta'

/**
 * A link somebody else can open. In a store build it needs the web address in app.meta.ts: until that is set there is no
 * link to give, and what is shared has to work without one.
 */
export function linkTo(path: string): string | undefined {
  if (appMeta.hostname)
    return `https://${appMeta.hostname}${path}`
  return isNativePlatform() ? undefined : `${window.location.origin}${path}`
}

import { isNativePlatform } from '@ld/native'
import { getEnvConfig, getFrontendOrigin } from '@/config/env.config'
import { joinPlace } from '@/lib/places'

/** The web address of the game. An app on a phone has none of its own: it is built in from `hostname` in app.meta.ts. */
const webAddress = () => isNativePlatform() ? getEnvConfig().VITE_FRONTEND_URL : getFrontendOrigin()

interface Invite { title: string, text: string, url?: string }

/** What is sent to somebody to get them to a table. The code is always in it, and a link once there’s somewhere for it to go. */
export function inviteTo({ name, code }: { name: string, code: string }): Invite {
  const address = webAddress()
  const text = `The Sunday fair on Flea Market: join ${name} with the code ${code}`
  return address ? { title: 'Flea Market', text, url: `${address}${joinPlace(code)}` } : { title: 'Flea Market', text }
}

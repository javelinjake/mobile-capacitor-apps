import { copyText, isNativePlatform, share } from '@ld/native'
import { getEnvConfig, getFrontendOrigin } from '@/config/env.config'

/** Where a mate goes when they tap it: the web app, or this one if they have it. Null in an app that has no web address yet. */
export function linkTo(path: string): string | null {
  return isNativePlatform() && !getEnvConfig().VITE_FRONTEND_URL ? null : `${getFrontendOrigin()}${path}`
}

export type Sent = 'sent' | 'copied' | 'cancelled' | 'failed'

/** Opens the phone's share sheet. Where there is none, the words and the link are copied instead. */
export async function sendLink({ title, text, path }: { title: string, text: string, path: string }): Promise<Sent> {
  const url = linkTo(path)
  const result = await share({ title, text, ...(url ? { url } : {}) })
  if (result !== 'unavailable')
    return result === 'shared' ? 'sent' : 'cancelled'
  return await copyText([text, url].filter(Boolean).join(' ')) === 'copied' ? 'copied' : 'failed'
}

export function inviteFor({ name, code }: { name: string, code: string }) {
  return {
    title: name,
    text: `Same track, same car, every day. Come and race us in ${name}. The code is ${code}.`,
    path: `/join/${code}`,
  }
}

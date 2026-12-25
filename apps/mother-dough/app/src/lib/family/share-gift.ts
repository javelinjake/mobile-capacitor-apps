import { copyText, isNativePlatform, share } from '@ld/native'
import { getFrontendOrigin } from '@/config/env.config'
import { giftPlace } from '@/lib/places'

/** The link that goes with a piece. It opens the app where it is installed, and a page in a browser where it isn't. */
export const giftLink = (code: string) => `${getFrontendOrigin()}${giftPlace(code)}`

/** Whether there is a share sheet to open. Every phone has one, and most desktop browsers don't. */
export const canSend = () => isNativePlatform() || typeof navigator.share === 'function'

/** For a Copy button: throws when the phone won't, so the button never says it has. */
export async function copyLink(link: string) {
  if (await copyText(link) !== 'copied')
    throw new Error('No clipboard')
}

/** The phone's own share sheet, with the words and the link in the same message. */
export async function sendGift(code: string, name: string) {
  const text = `I’ve split my sourdough starter. Here’s half of ${name}. Name him and he’s yours.`
  await share({ title: `A piece of ${name}`, text, url: giftLink(code) })
}

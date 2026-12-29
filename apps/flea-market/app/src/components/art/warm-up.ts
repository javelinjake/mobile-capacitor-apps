import { ALL_FACES } from './people'
import { ALL_THINGS } from './things'

const kept: HTMLImageElement[] = []

/** Fetches every face and thing while the first screen is being looked at, so none of them pops in at the stall. */
export function warmUpPictures() {
  if (kept.length > 0)
    return
  for (const url of [...ALL_THINGS, ...ALL_FACES]) {
    const image = new Image()
    image.src = url
    kept.push(image)
  }
}

import type { Edition } from '@ld/undisclosed-fee-core'

// One api serves one sport. `quizServer` sets it once, before Payload reads the config; everything here asks for it.

let current: { edition: Edition, appName: string } | undefined

export function setQuizServer(edition: Edition, appName: string) {
  current = { edition, appName }
}

function server() {
  if (!current)
    throw new Error('quizServer() has not been called: payload.config.ts must build its config with it.')
  return current
}

/** The sport this api serves: its topics, who can be an answer, the default config and its words. */
export function edition(): Edition {
  return server().edition
}

/** The app's name, as the title of a push. */
export function appName(): string {
  return server().appName
}

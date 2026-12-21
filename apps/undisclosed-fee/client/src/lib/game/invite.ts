import { appMeta } from '../../config/client'
import { getEnvConfig } from '../../config/env.config'

/** The link mates tap to join a league: the web app's address, which also opens the installed app (App Links). */
export function inviteUrl(code: string): string {
  const origin = appMeta().hostname
    ? `https://${appMeta().hostname}`
    : getEnvConfig().VITE_FRONTEND_URL || (typeof window !== 'undefined' && window.location.protocol.startsWith('http') ? window.location.origin : 'https://[your-domain]')
  return `${origin}/join/${code}`
}

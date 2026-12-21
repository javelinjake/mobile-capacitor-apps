// Studio listens on this computer only. These checks stop a web page open in the same browser from using it: a
// page elsewhere cannot send JSON here without the browser asking first (which it never gets an answer to), and a
// site that points its own name at 127.0.0.1 is refused by the Host check.

export interface Incoming {
  method: string
  headers: Record<string, string | string[] | undefined>
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim().toLowerCase()

/** The names Studio answers to on `port`. */
export const hostsFor = (port: number) => [`127.0.0.1:${port}`, `localhost:${port}`]

/** Why a request is refused, or null when it may go ahead. */
export function refusal(request: Incoming, port: number): string | null {
  const hosts = hostsFor(port)
  const host = one(request.headers.host)
  if (!host || !hosts.includes(host))
    return 'Studio only answers on this computer.'
  const method = request.method.toUpperCase()
  if (method === 'GET' || method === 'HEAD')
    return null
  const origin = one(request.headers.origin)
  if (!origin || !hosts.some(h => origin === `http://${h}`))
    return 'Changes are only taken from Studio\'s own page.'
  if (!one(request.headers['content-type'])?.startsWith('application/json'))
    return 'Send JSON.'
  return null
}

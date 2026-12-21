import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'

export const KEYCHAIN_SERVICE = 'ld-provision'

/** Account keys, each stored in macOS Keychain under `ld-provision` with this account name. */
export const ACCOUNT_KEYS = {
  vercel: 'vercel-token',
  neon: 'neon-api-key',
  resend: 'resend-api-key',
  google: 'google-provisioner-key',
  digitalocean: 'digitalocean-token',
  porkbunApi: 'porkbun-api-key',
  porkbunSecret: 'porkbun-secret-key',
} as const

export type AccountKey = typeof ACCOUNT_KEYS[keyof typeof ACCOUNT_KEYS]

export type SecretReader = (name: AccountKey) => Promise<string>

export class MissingKeyError extends Error {
  constructor(name: AccountKey) {
    super(`No "${name}" in Keychain. Add it with: security add-generic-password -s ${KEYCHAIN_SERVICE} -a ${name} -w`)
  }
}

/**
 * `security -w` prints a value as hex when it contains line breaks or other non-printing characters,
 * as a pasted JSON key file does. Decodes that back; leaves ordinary tokens alone.
 */
export function decodeKeychainValue(value: string) {
  if (value.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(value))
    return value
  const decoded = Buffer.from(value, 'hex').toString('utf8')
  return decoded.trimStart().startsWith('{') ? decoded : value
}

/** Reads each account key from Keychain once per run. Values are kept in memory only. */
export function keychainReader(): SecretReader {
  const cache = new Map<AccountKey, string>()
  return async (name) => {
    const cached = cache.get(name)
    if (cached)
      return cached
    let value: string
    try {
      value = execFileSync('security', ['find-generic-password', '-s', KEYCHAIN_SERVICE, '-a', name, '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    }
    catch {
      throw new MissingKeyError(name)
    }
    if (!value)
      throw new MissingKeyError(name)
    value = decodeKeychainValue(value)
    cache.set(name, value)
    return value
  }
}

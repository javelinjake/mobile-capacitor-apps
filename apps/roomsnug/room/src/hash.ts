/**
 * Random ids, the device hash and a careful string compare. All of it is the platform's Web Crypto, which the
 * Workers runtime and Node (for the tests) both have.
 */

const toHex = (bytes: Uint8Array) => [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')

/** Random bytes from the platform's crypto, as hex. 16 bytes is the 128 bits a token or a seed needs. */
export function randomHex(bytes = 16): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)))
}

/** A fresh 32-bit seed for the (not secret) random choice of a room code. */
export function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}

/**
 * What is kept of a device id: SHA-256 of the id and a secret salt. The id itself is never stored or logged, and
 * without the salt a hash cannot be matched to an id by anyone who sees it.
 */
export async function deviceHash(deviceId: string, salt: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${deviceId}`))
  return toHex(new Uint8Array(digest))
}

/** Whether two secrets are the same, taking the same time whether they differ at the first letter or the last. */
export function sameSecret(given: string, expected: string): boolean {
  let difference = given.length ^ expected.length
  for (let index = 0; index < expected.length; index++)
    difference |= (given.charCodeAt(index) || 0) ^ expected.charCodeAt(index)
  return difference === 0
}

/** The size of a text frame in bytes. Stops counting properly once it is clearly over `limit`. */
export function textBytes(text: string, limit: number): number {
  // Every character is at least one byte, so a text longer than the limit is over it without encoding it.
  return text.length > limit ? text.length : new TextEncoder().encode(text).byteLength
}

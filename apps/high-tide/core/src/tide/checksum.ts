/** FNV-1a over the bytes of every number, so one different bit anywhere shows. For comparing phones, not for secrets. */
export function checksum(...lists: Float64Array[]): string {
  let hash = 0x811C9DC5
  for (const list of lists) {
    for (const byte of new Uint8Array(list.buffer, list.byteOffset, list.byteLength)) {
      hash ^= byte
      hash = Math.imul(hash, 0x01000193)
    }
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

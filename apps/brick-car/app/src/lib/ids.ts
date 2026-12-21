/**
 * The random source for new car, part, run and replay ids: the platform's crypto, a fresh number each call. The rules
 * package never picks a random source itself (it must stay deterministic), so the app passes this one in.
 */
export function idRandom(): number {
  const [value] = crypto.getRandomValues(new Uint32Array(1))
  return value! / 0x1_0000_0000
}

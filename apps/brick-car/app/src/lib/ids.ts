/**
 * The random source for new car, part, run and replay ids: the platform's crypto, a fresh number each call. The rules
 * package never picks a random source itself (it must stay deterministic), so the app passes this one in.
 */
export function idRandom(): number {
  const [value] = crypto.getRandomValues(new Uint32Array(1))
  return value! / 0x1_0000_0000
}

/** What the rules need to make or copy a car: fresh ids, and when it was saved, by this device's clock. */
export function newCarStamp() {
  return { now: Date.now(), random: idRandom }
}

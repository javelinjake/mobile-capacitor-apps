import { mockStorage } from '@/lib/platform/mock-storage'

const KEY = 'one-lap-mock-clock'

/** The pretend server's clock. A test sets it to a time, and it carries on from there. */
export function mockNow(): number {
  const [at, setAt] = (mockStorage().getItem(KEY) ?? '').split(' ').map(Number)
  return at && setAt !== undefined ? at + (Date.now() - setAt) : Date.now()
}

/** The words to put in storage before the page opens, to start it at a time. */
export const mockClockEntry = (at: number) => [KEY, `${at} ${Date.now()}`] as const

export function setMockNow(at: number) {
  mockStorage().setItem(...mockClockEntry(at))
}

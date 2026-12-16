/** The render clock: the same time base as animation frames. Kept out of components, which never read clocks. */
export function renderNow(): number {
  return performance.now()
}

import type { Page } from '@ld/little-fixing-core'

/** Every page there is: the village's own, the ones about the phone, the back of the notebook, and one only a test build has. The last one opened is the one you see. */
export type AppPage = Page | { kind: 'title' } | { kind: 'hello' } | { kind: 'settings' } | { kind: 'controls' } | { kind: 'shells' } | { kind: 'finds' } | { kind: 'playtest' }

export function createPages() {
  let open: AppPage[] = []
  return {
    get top(): AppPage | null { return open.at(-1) ?? null },
    open(page: AppPage) {
      open = [...open.filter(({ kind }) => kind !== page.kind), page]
    },
    /** Closes the one on top. The title page is not for closing: you choose something on it. */
    close(): boolean {
      if (open.length === 0 || open.at(-1)!.kind === 'title')
        return false
      open = open.slice(0, -1)
      return true
    },
    /** B, or Android's Back. The ending is not for backing out of either, nor is the end of a village: nobody gets a second look. */
    back(): boolean {
      const top = open.at(-1)?.kind
      return top !== 'ending' && top !== 'finale' && this.close()
    },
    clear() {
      open = []
    },
  }
}

export type Pages = ReturnType<typeof createPages>

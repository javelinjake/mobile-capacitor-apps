import { test as base } from '@playwright/test'

export { expect } from '@playwright/test'

/** The first-run cards, seen already. `first-run.spec.ts`, which is about them, uses Playwright's own `test`. */
export const test = base.extend({
  context: async ({ context }, run) => {
    await context.addInitScript(() => localStorage.setItem('gym-welcome', 'seen'))
    await run(context)
  },
})

import { createEslintConfig } from '@ld/config-eslint'

export default createEslintConfig(import.meta.dirname).append({
  // Written by scripts/solve.ts and scripts/make-dailies.ts, one beach to a line.
  ignores: ['solutions/**', 'src/daily/dailies.json'],
})

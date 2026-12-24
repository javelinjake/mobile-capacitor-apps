import { createEslintConfig, formattedNumbers, noRawColors } from '@ld/config-eslint'

// Every colour comes from the DaisyUI theme through its tokens, the drawings included. The status bar's hex colours live
// in theme.config.ts.
export default createEslintConfig(import.meta.dirname).append(noRawColors(['src/config/theme.config.ts']), formattedNumbers())

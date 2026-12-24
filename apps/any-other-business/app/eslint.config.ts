import { createEslintConfig, formattedNumbers, noRawColors } from '@ld/config-eslint'

// Every colour comes from the DaisyUI theme through its tokens. The status bar's hex colour lives in theme.config.ts,
// and the birds and pictures (drawn in SVG, also outside the page for the share picture) take theirs from palette.ts.
export default createEslintConfig(import.meta.dirname).append(noRawColors(['src/config/theme.config.ts', 'src/components/palette.ts']), formattedNumbers())

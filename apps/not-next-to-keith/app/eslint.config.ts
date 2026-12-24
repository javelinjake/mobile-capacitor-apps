import { createEslintConfig, formattedNumbers, noRawColors } from '@ld/config-eslint'

// Every colour comes from the DaisyUI theme through its tokens. The status bar's hex colours live in theme.config.ts,
// and the family's hair, faces and clothes (drawn in SVG, also outside the page for the share picture) in palette.ts.
export default createEslintConfig(import.meta.dirname).append(noRawColors(['src/config/theme.config.ts', 'src/components/faces/palette.ts']), formattedNumbers())

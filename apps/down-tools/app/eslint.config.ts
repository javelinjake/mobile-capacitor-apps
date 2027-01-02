import { createEslintConfig, formattedNumbers, noRawColors } from '@ld/config-eslint'

// Every colour comes from the DaisyUI theme through its tokens. The status bar's hex colours live in theme.config.ts,
// and the 3D scene's (three.js takes colour values, not CSS tokens) in lib/scene/palette.ts and strata.ts.
export default createEslintConfig(import.meta.dirname).append(noRawColors(['src/config/theme.config.ts', 'src/lib/scene/palette.ts', 'src/lib/scene/strata.ts']), formattedNumbers())

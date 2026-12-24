import { createEslintConfig, formattedNumbers, noRawColors } from '@ld/config-eslint'

// The pixel art is drawn in code, so its paint box is the one place colours are written down.
export default createEslintConfig(import.meta.dirname).append(noRawColors(['src/world/art/**']), formattedNumbers())

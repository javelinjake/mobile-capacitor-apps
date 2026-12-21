import { createEslintConfig, formattedNumbers } from '@ld/config-eslint'

// Numbers on screen go through @ld/utils/number/format-number, so none print with float noise.
export default createEslintConfig(import.meta.dirname).append(formattedNumbers())

import { createEslintConfig, formattedNumbers, noRawColors } from '@ld/config-eslint'

export default createEslintConfig(import.meta.dirname).append(noRawColors(), formattedNumbers())

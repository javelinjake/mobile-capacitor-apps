import { createEslintConfig, noRawColors } from '@ld/config-eslint'

// Every colour comes from a theme file (`@ld/roomsnug-content`, `themes/*.json`) through the tokens in `theme.css`.
export default createEslintConfig(import.meta.dirname).append(noRawColors())

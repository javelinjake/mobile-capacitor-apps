import { createEslintConfig, nodeScripts } from '@ld/config-eslint'

export default createEslintConfig(import.meta.dirname).append(nodeScripts())

import { createEslintConfig, nodeScripts } from '@ld/config-eslint'

// The generator is a Node script that reports what it wrote.
export default createEslintConfig(import.meta.dirname).append({ files: ['generator/**'], ...nodeScripts() })

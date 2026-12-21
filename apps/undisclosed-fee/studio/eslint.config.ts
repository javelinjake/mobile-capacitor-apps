import { createEslintConfig, nodeScripts } from '@ld/config-eslint'

// The screens follow the app rules; server/ is a Node program that reads the environment and writes to the terminal.
export default createEslintConfig(import.meta.dirname).append({ files: ['server/**', 'tests/**'], ...nodeScripts() })

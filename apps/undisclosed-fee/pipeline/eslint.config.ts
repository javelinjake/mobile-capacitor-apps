import { createEslintConfig, nodeScripts } from '@ld/config-eslint'

// A command-line tool: it reads the environment and writes to the terminal.
export default createEslintConfig(import.meta.dirname).append({ files: ['src/cli.ts', 'src/review/**', 'src/commands.ts'], ...nodeScripts() })

import { createEslintConfig, nodeScripts } from '@ld/config-eslint'

// The season maker is a Node script that reports what it made. It writes `data` itself, a line to a day.
export default createEslintConfig(import.meta.dirname)
  .append({ ignores: ['data/**'] })
  .append({ files: ['scripts/**'], ...nodeScripts() })

import { createEslintConfig, nodeScripts } from '@ld/config-eslint'

// The generator is a set of Node scripts that fetch pages and report what they wrote. Its facts and fame files are
// written one record per line, so a fresh fetch diffs by record; they are data, not code.
export default createEslintConfig(import.meta.dirname)
  .append({ files: ['generator/**'], ...nodeScripts() })
  .append({ ignores: ['generator/facts.json', 'generator/fame.json'] })

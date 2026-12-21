import { createEslintConfig, nodeScripts } from '@ld/config-eslint'

// A command-line tool: printing the plan is its job.
export default createEslintConfig(import.meta.dirname).append(nodeScripts()).append({
  rules: { 'no-console': 'off' },
})

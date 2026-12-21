import { createEslintConfig } from '@ld/config-eslint'

// `.wrangler` is wrangler's local state and build cache.
export default createEslintConfig(import.meta.dirname).append({ ignores: ['.wrangler/**'] })

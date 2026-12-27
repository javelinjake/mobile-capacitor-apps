import config from '../../../vitest.config'

export default { ...config, test: { ...config.test, include: ['tests/unit/playtest/record.ts'] } }

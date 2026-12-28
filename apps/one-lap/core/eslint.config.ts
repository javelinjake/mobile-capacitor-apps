import { createEslintConfig } from '@ld/config-eslint'

const WHY = 'Phones and the server must get the same answer to the last digit. Only Math.sqrt, min, max, abs, round and floor promise that.'

export default [
  ...await createEslintConfig(import.meta.dirname),
  {
    files: ['src/car/step-car.ts', 'src/track/loop.ts', 'src/lap/replay.ts'],
    rules: {
      'no-restricted-syntax': ['error', { selector: 'MemberExpression[object.name="Math"]:not([computed=false][property.name=/^(sqrt|min|max|abs|round|floor)$/])', message: WHY }, { selector: 'Identifier[name="Math"]:not(MemberExpression > Identifier.object)', message: WHY }, { selector: 'BinaryExpression[operator="**"]', message: WHY }, { selector: 'AssignmentExpression[operator="**="]', message: WHY }],
    },
  },
]

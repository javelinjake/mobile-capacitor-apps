import type { SportPack } from './pack'
import process from 'node:process'
import { createInterface } from 'node:readline/promises'
import { command } from './commands'

// The command line: it reads argv and the terminal, and every step stays callable from anything else. A sport's
// content package calls `runPipeline` with its plug-in; this package's own `pipeline` script runs football.

let reader: ReturnType<typeof createInterface> | undefined
let lines: AsyncIterator<string> | undefined

async function ask(prompt: string): Promise<string | null> {
  reader ??= createInterface({ input: process.stdin })
  lines ??= reader[Symbol.asyncIterator]()
  process.stdout.write(prompt)
  const next = await lines.next()
  return next.done ? null : next.value
}

export async function runPipeline(pack: SportPack, argv: string[] = process.argv.slice(2)): Promise<void> {
  try {
    // pnpm passes a `--` through.
    process.exitCode = await command(argv.filter(a => a !== '--'), { env: process.env, say: line => console.log(line), ask }, pack)
  }
  catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
  finally {
    reader?.close()
  }
}

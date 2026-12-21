import process from 'node:process'
import { createInterface } from 'node:readline'

function requireTty() {
  if (!process.stdin.isTTY)
    throw new Error('This needs an interactive terminal.')
}

export async function ask(question: string): Promise<string> {
  requireTty()
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    return await new Promise(resolve => rl.question(question, answer => resolve(answer.trim())))
  }
  finally {
    rl.close()
  }
}

/** Reads a line without echoing it. */
export async function askHidden(question: string): Promise<string> {
  requireTty()
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  const output = rl as unknown as { _writeToOutput: (text: string) => void }
  let prompted = false
  output._writeToOutput = (text: string) => {
    if (!prompted) {
      process.stdout.write(text)
      prompted = true
    }
  }
  try {
    return await new Promise(resolve => rl.question(question, (answer) => {
      process.stdout.write('\n')
      resolve(answer)
    }))
  }
  finally {
    rl.close()
  }
}

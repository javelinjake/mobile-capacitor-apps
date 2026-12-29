import type { ReaderRequest } from './reader'
import { createReader } from './reader'

const read = createReader()

globalThis.addEventListener('message', (event: MessageEvent<ReaderRequest>) => {
  globalThis.postMessage(read(event.data))
})

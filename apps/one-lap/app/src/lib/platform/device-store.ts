import type { StateCreator } from 'zustand'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** A small store kept on this device between launches: choices and counts, never anything secret. */
export function createDeviceStore<T>(name: string, start: StateCreator<T>) {
  return create<T>()(persist(start, { name: `one-lap-${name}` }) as StateCreator<T>)
}

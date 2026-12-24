import type { Wedding } from '../src/types'
import { readdirSync, readFileSync } from 'node:fs'

const FOLDER = new URL('../weddings/', import.meta.url)

export function readWeddings(file: string): Wedding[] {
  return JSON.parse(readFileSync(new URL(file, FOLDER), 'utf8')) as Wedding[]
}

/** The daily files, oldest year first. */
export function dailyFiles(): string[] {
  return readdirSync(FOLDER).filter(file => /^daily-\d{4}\.json$/.test(file)).sort()
}

export function allFiles(): string[] {
  return readdirSync(FOLDER).filter(file => file.endsWith('.json')).sort()
}

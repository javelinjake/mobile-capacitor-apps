import type { Counts } from './counts-list'
import { createKeyValueStorage } from '@ld/native'
import { createTelemetry, loadConsent, saveConsent } from '@ld/telemetry'
import { postHogSink } from '@ld/telemetry/browser'
import { useSyncExternalStore } from 'react'

/**
 * Eight anonymous counts, sent only by somebody who has said yes. They are asked once, as the game opens for the second
 * time, and can change their mind in Settings. A build with no key (`VITE_POSTHOG_KEY`) never asks and never sends.
 */

const storage = createKeyValueStorage('lf')
const key = import.meta.env.VITE_POSTHOG_KEY?.trim()
// Crash reports are not offered, so the code for them is left out of the app altogether.
const telemetry = createTelemetry<Counts>(key ? { analytics: postHogSink({ key, host: import.meta.env.VITE_POSTHOG_HOST }) } : {})

/** Waits, unsent, until there is a yes. A no throws it away. */
export const count = telemetry.track

export interface Counting {
  /** This build can count, so Settings has a switch for it. */
  isOffered: boolean
  isOn: boolean
  /** Time to ask: the second time the game is opened, and only until it is answered. */
  isAsking: boolean
}

let current: Counting = { isOffered: Boolean(key), isOn: false, isAsking: false }
const listeners = new Set<() => void>()

function set(patch: Partial<Counting>) {
  current = { ...current, ...patch }
  for (const listener of listeners)
    listener()
}

const OPENED = 'opened'

/** Once, as the app opens. */
export async function startCounts() {
  if (!key)
    return
  await telemetry.setConsent(await loadConsent(storage))
  const opened = await storage.get(OPENED)
  set({ isOn: telemetry.consent.analytics, isAsking: opened !== null && !telemetry.consent.decided })
  if (opened === null)
    await storage.set(OPENED, 'yes')
}

export async function answerCounts(isYes: boolean) {
  set({ isOn: isYes, isAsking: false })
  const consent = { analytics: isYes, crashReports: false, decided: true }
  await saveConsent(storage, consent)
  await telemetry.setConsent(consent)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useCounts = () => useSyncExternalStore(subscribe, () => current)

import { QueueStrategy, TextToSpeech } from '@capacitor-community/text-to-speech'

/**
 * Says a few words aloud in the phone's own voice, cutting off whatever it was still saying. For something the player
 * has asked to hear, on top of (never instead of) a live region for a screen reader. It respects the silent switch and
 * plays over the app's own sound. False when this device has no voice.
 */
export async function sayAloud(words: string, { language = 'en-GB' }: { language?: string } = {}): Promise<boolean> {
  try {
    await TextToSpeech.speak({ text: words, lang: language, category: 'ambient', queueStrategy: QueueStrategy.Flush })
    return true
  }
  catch {
    return false
  }
}

export async function stopSaying() {
  await TextToSpeech.stop().catch(() => undefined)
}

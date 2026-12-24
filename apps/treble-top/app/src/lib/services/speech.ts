import { sayAloud, stopSaying } from '@ld/native/speech'

/** "Say the score out loud", in the phone's own voice, for somebody who has asked for it in Settings. */
export function speak(words: string) {
  void sayAloud(words)
}

export function stopSpeaking() {
  void stopSaying()
}

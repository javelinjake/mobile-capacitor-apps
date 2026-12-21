import { createKeyValueStorage } from '@ld/native'

/** Small things kept on this device: the name last used, the seat in each room, the choices made in Settings. */
export const preferenceStorage = createKeyValueStorage('roomsnug')

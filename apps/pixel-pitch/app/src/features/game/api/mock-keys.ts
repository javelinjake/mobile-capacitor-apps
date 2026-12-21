import { useAuthStore } from '@/stores/auth.store'

/** Every key the mock game saves starts with this (the club, challenge, crews, wall, cup and clock), so a reset can find them all. */
export const MOCK_PREFIX = 'pp-mock-'

/** The key of one kind of mock data for the signed-in user (or the device, before sign-in). */
export const mockUserKey = (kind: string) => `${MOCK_PREFIX}${kind}:${useAuthStore.getState().userId ?? 'anonymous'}`

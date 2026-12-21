/**
 * Sent on `window` when the mock data's clock moves (tests and the playtest tools). Mock data only: a live build never
 * sends it. Everything cached was fresh by the old time, so the session's query cache is read again.
 */
export const MOCK_CLOCK_EVENT = 'pp-mock-clock'

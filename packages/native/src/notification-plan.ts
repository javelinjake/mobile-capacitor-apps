// The local notification policy lives in `@ld/utils/notifications/policy`, shared with the server's push checks.
// This module keeps its old import path working.
export { DEFAULT_MAX_PER_DAY, DEFAULT_QUIET_HOURS, planNotifications } from '@ld/utils/notifications/policy'
export type { NotificationPlan, NotificationPolicy, QuietHours } from '@ld/utils/notifications/policy'

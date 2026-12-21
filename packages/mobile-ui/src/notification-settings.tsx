import { useId, useState } from 'react'
import { BottomSheet } from './lists'
import { SettingsGroup, SettingsRow, SwitchRow } from './settings'

export interface QuietHours {
  /** 'HH:MM', 24-hour. */
  start: string
  end: string
}

export type NotificationPermission = 'granted' | 'denied' | 'prompt' | 'unsupported'

/** Every word the panel shows, so an app can use its own voice. */
export interface NotificationSettingsText {
  heading: string
  enableTitle: string
  enableBody: string
  enableAction: string
  deniedTitle: string
  deniedBody: string
  unsupportedTitle: string
  unsupportedBody: string
  quietHours: string
  quietHoursOff: string
  quietHoursHelp: string
  from: string
  until: string
  off: string
  save: string
}

const DEFAULT_NOTIFICATION_TEXT: NotificationSettingsText = {
  heading: 'Notifications',
  enableTitle: 'Notifications are off',
  enableBody: 'Turn them on to hear when something happens.',
  enableAction: 'Turn on',
  deniedTitle: 'Notifications are blocked',
  deniedBody: 'Allow them for this app in your phone\'s settings.',
  unsupportedTitle: 'Not available here',
  unsupportedBody: 'This device cannot show notifications.',
  quietHours: 'Quiet hours',
  quietHoursOff: 'Off',
  quietHoursHelp: 'Nothing arrives between these times.',
  from: 'From',
  until: 'Until',
  off: 'Off',
  save: 'Save',
}

function QuietHoursSheet({
  open,
  value,
  text,
  onClose,
  onChange,
}: {
  open: boolean
  value: QuietHours | null
  text: NotificationSettingsText
  onClose: () => void
  onChange: (value: QuietHours | null) => void
}) {
  const id = useId()
  const [start, setStart] = useState(value?.start ?? '22:00')
  const [end, setEnd] = useState(value?.end ?? '08:00')
  return (
    <BottomSheet open={open} title={text.quietHours} onClose={onClose}>
      <p className="mb-3 text-sm text-base-content/70">{text.quietHoursHelp}</p>
      <div className="grid grid-cols-2 gap-3">
        <label htmlFor={`${id}-start`} className="flex flex-col gap-1">
          <span className="ld-label text-sm">{text.from}</span>
          <input id={`${id}-start`} type="time" className="input w-full" value={start} onChange={event => setStart(event.target.value)} />
        </label>
        <label htmlFor={`${id}-end`} className="flex flex-col gap-1">
          <span className="ld-label text-sm">{text.until}</span>
          <input id={`${id}-end`} type="time" className="input w-full" value={end} onChange={event => setEnd(event.target.value)} />
        </label>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn btn-outline min-h-11"
          onClick={() => {
            onChange(null)
            onClose()
          }}
        >
          {text.off}
        </button>
        <button
          type="button"
          className="btn btn-primary min-h-11"
          disabled={!start || !end}
          onClick={() => {
            onChange({ start, end })
            onClose()
          }}
        >
          {text.save}
        </button>
      </div>
    </BottomSheet>
  )
}

/**
 * Notification preferences: a row to turn notifications on when the device has not allowed them, a switch per kind
 * of notification, and quiet hours chosen in a sheet. Presentational: the app owns the permission check (through
 * the native package), stores the choices and passes them back.
 */
export function NotificationSettings({
  types,
  enabled,
  onToggle,
  quietHours,
  onQuietHoursChange,
  status,
  onEnable,
  disabled = false,
  text: textOverrides,
}: {
  types: Array<{ id: string, label: string, description?: string }>
  enabled: string[]
  onToggle: (id: string, on: boolean) => void
  quietHours: QuietHours | null
  onQuietHoursChange: (value: QuietHours | null) => void
  status?: NotificationPermission
  onEnable?: () => void
  disabled?: boolean
  text?: Partial<NotificationSettingsText>
}) {
  const text = { ...DEFAULT_NOTIFICATION_TEXT, ...textOverrides }
  const [sheetOpen, setSheetOpen] = useState(false)
  // Each opening starts from the saved value.
  const [sheetKey, setSheetKey] = useState(0)
  const blocked = status === 'denied' || status === 'unsupported'
  const switchesDisabled = disabled || blocked

  return (
    <>
      <SettingsGroup label={text.heading}>
        {status === 'prompt'
          ? (
              <li className="flex min-h-14 items-center gap-3 px-4 py-2">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{text.enableTitle}</span>
                  <span className="text-sm text-base-content/70">{text.enableBody}</span>
                </span>
                {onEnable
                  ? <button type="button" className="btn btn-primary btn-sm min-h-11 shrink-0" disabled={disabled} onClick={onEnable}>{text.enableAction}</button>
                  : null}
              </li>
            )
          : null}
        {status === 'denied' ? <SettingsRow label={text.deniedTitle} description={text.deniedBody} onClick={onEnable} /> : null}
        {status === 'unsupported' ? <SettingsRow label={text.unsupportedTitle} description={text.unsupportedBody} /> : null}
        {types.map(type => (
          <SwitchRow
            key={type.id}
            label={type.label}
            description={type.description}
            checked={enabled.includes(type.id)}
            disabled={switchesDisabled}
            onChange={on => onToggle(type.id, on)}
          />
        ))}
        <SettingsRow
          label={text.quietHours}
          value={quietHours ? `${quietHours.start}–${quietHours.end}` : text.quietHoursOff}
          disabled={switchesDisabled}
          onClick={() => {
            setSheetKey(key => key + 1)
            setSheetOpen(true)
          }}
        />
      </SettingsGroup>
      {/* Outside the list: the sheet is a dialog, not a row. */}
      <QuietHoursSheet
        key={sheetKey}
        open={sheetOpen}
        value={quietHours}
        text={text}
        onClose={() => setSheetOpen(false)}
        onChange={onQuietHoursChange}
      />
    </>
  )
}

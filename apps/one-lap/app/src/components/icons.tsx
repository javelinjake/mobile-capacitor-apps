interface IconProps { className?: string }

function Icon({ path, width, className = 'size-7' }: IconProps & { path: string, width: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`block flex-none ${className}`}>
      <path d={path} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const BackIcon = (props: IconProps) => <Icon path="M15 5l-7 7 7 7" width={3} {...props} />
export const ForwardIcon = (props: IconProps) => <Icon path="M9 5l7 7-7 7" width={3} {...props} />
export const TickIcon = (props: IconProps) => <Icon path="M5 13l4 4L19 7" width={3.6} {...props} />
export const PauseIcon = (props: IconProps) => <Icon path="M9 5v14M15 5v14" width={3.4} {...props} />
export const LockIcon = (props: IconProps) => <Icon path="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" width={2.8} {...props} />
export const SettingsIcon = (props: IconProps) => <Icon path="M4 7h8M18 7h2M4 17h2M12 17h8M15 4a3 3 0 1 0 0 6a3 3 0 1 0 0 -6M9 14a3 3 0 1 0 0 6a3 3 0 1 0 0 -6" width={2.4} {...props} />

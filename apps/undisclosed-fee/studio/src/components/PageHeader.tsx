import type { ReactNode } from 'react'

export function PageHeader({ title, children, actions }: { title: string, children?: ReactNode, actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold">{title}</h1>
        {children ? <p className="mt-1 text-sm text-base-content/70">{children}</p> : null}
      </div>
      {actions ? <div className="ml-auto flex gap-2">{actions}</div> : null}
    </div>
  )
}

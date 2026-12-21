import { LostItemArt } from './lost-items'

/** An item of lost property on its own, at any size. Decorative: its name is always written beside it. */
export function LostItemPicture({ id, className = '' }: { id: string, className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`block ${className}`} aria-hidden="true">
      <LostItemArt id={id} />
    </svg>
  )
}

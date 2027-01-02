import sheet from '@/assets/pictures.json'
import pictures from '@/assets/pictures.webp'

/**
 * One of the pictures of things in the game, off the sheet that `art/pictures.py` takes. Decorative: whatever it sits in
 * has the name. `hidden` shows only its shape, for what has not been found yet.
 */
export function Picture({ name, hidden = false, className = 'size-12' }: { name: string, hidden?: boolean, className?: string }) {
  const at = sheet.names.indexOf(name)
  const column = at % sheet.columns
  const row = Math.floor(at / sheet.columns)
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-no-repeat ${hidden ? 'dt-hidden' : ''} ${className}`}
      style={{
        backgroundImage: `url("${pictures}")`,
        backgroundSize: `${sheet.columns * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${column / (sheet.columns - 1) * 100}% ${row / (sheet.rows - 1) * 100}%`,
      }}
    />
  )
}

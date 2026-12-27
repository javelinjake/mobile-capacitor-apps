/** "Little Fixing", with a hole the shape of an F until you have fitted it. */
export function GameName({ id, hasF }: { id?: string, hasF: boolean }) {
  return (
    <h1 id={id} aria-label={hasF ? 'Little Fixing' : 'Little Fixing, with the F missing'} className="lf-title-name">
      <span>Little</span>
      {' '}
      <span>
        <span className={hasF ? undefined : 'lf-title-socket'}>F</span>
        ixing
      </span>
    </h1>
  )
}

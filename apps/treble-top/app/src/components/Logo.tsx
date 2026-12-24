/** The game’s name, as it is on the box: big, tilted, with the board’s three colours stacked behind it. */
export function Logo() {
  return (
    <h1 aria-label="Treble Top" className="big-words logo text-center text-[4.125rem] uppercase leading-[0.98] text-white short:text-[3rem]">
      <span aria-hidden="true">
        Treble
        <br />
        Top
      </span>
    </h1>
  )
}

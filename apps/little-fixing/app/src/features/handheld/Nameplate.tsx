/** "Little ▯ixing": the F never got printed, until you print it. The speaker beside it is five holes the shape of a nut. */
export function Nameplate({ hasF }: { hasF: boolean }) {
  return (
    <div className="flex h-10 items-center justify-between px-6">
      <p className="flex items-center text-3xl text-shell-ink" role="img" aria-label="Little Fixing">
        Little
        {hasF
          ? <span className="ml-2">F</span>
          : <span className="ml-2 mr-0.5 h-5 w-3 border-2 border-dashed border-shell-edge" />}
        ixing
      </p>
      <div className="flex w-[66px] flex-wrap justify-center gap-x-1.5 gap-y-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(nut => <span key={nut} className="lf-nut h-[15px] w-[17px]" />)}
      </div>
    </div>
  )
}

/** A bolt in its hole, or the hole. */
export function Bolt({ isMissing = false }: { isMissing?: boolean }) {
  return (
    <span className="flex size-[22px] items-center justify-center rounded-full bg-shell-edge" aria-hidden="true">
      {isMissing
        ? <span className="size-2.5 rounded-full bg-plate" />
        : <span className="lf-nut flex h-3.5 w-4 items-center justify-center !bg-base-200"><span className="size-1.5 rounded-full bg-info" /></span>}
    </span>
  )
}

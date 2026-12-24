/** How far the tide has got and how much castle there is. Nothing to press: it is out of their hands now. */
export function TidePanel({ wave, of, percent }: { wave: number, of: number, percent: number }) {
  return (
    <div className="flex flex-1 flex-col justify-center gap-3 pb-2">
      <h2 className="text-3xl">{wave === 0 ? 'Here it comes' : `Wave ${wave} of ${of}`}</h2>
      <div>
        <p id="castle-left" className="mb-1 text-lg font-bold">{`${percent}% standing`}</p>
        <progress className="progress progress-secondary h-[1.125rem] w-full rounded-full bg-panel-deep" value={percent} max={100} aria-labelledby="castle-left" />
      </div>
    </div>
  )
}

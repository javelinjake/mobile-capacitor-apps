import { useReportDrawing } from './use-report-drawing'

/** Report, in the corner of a drawing. */
export function ReportButton({ drawing }: { drawing: { id: string, ownerId: string } }) {
  const report = useReportDrawing()
  return (
    <button type="button" className="ld-box ld-box-focus absolute right-1.5 top-1.5 min-h-11 px-2.5 text-[13px] font-bold" onClick={() => report(drawing)}>
      Report
    </button>
  )
}

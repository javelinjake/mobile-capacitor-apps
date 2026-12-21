import { PageHeader } from '@/components/PageHeader'
import { ExportPanel } from '@/features/export/ExportPanel'

export function ExportPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Export">Writes the content files the game imports, once the checks pass.</PageHeader>
      <ExportPanel />
    </div>
  )
}

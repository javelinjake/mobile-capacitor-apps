import { useGoBack } from '@ld/app-kit/router'
import { NotebookScreen } from '@/features/notebook/NotebookScreen'

export function NotebookPage() {
  return <NotebookScreen onBack={useGoBack()} />
}

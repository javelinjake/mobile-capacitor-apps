import { AppBar, ScreenContent } from '@ld/mobile-ui'
import { useNavigate } from 'react-router'
import { BackupSettings } from '@/features/settings/BackupSettings'
import { HistoryExport } from '@/features/settings/HistoryExport'
import { SaveError } from '@/features/workout/SaveError'

export function BackupPage() {
  const navigate = useNavigate()
  return (
    <>
      <AppBar title="Backup and export" onHome={() => navigate('/')} onBack={() => navigate('/settings')} />
      <ScreenContent>
        <SaveError />
        <BackupSettings />
        <HistoryExport />
      </ScreenContent>
    </>
  )
}

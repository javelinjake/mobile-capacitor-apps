import { SafeAreaView } from '@ld/mobile-ui'
import { Link, Outlet } from 'react-router'
import { Logo } from '@/components/brand/Logo'

/** Saving an account, or signing in to one: optional, reached from Settings. */
export function AuthLayout() {
  return (
    <SafeAreaView className="flex min-h-dvh flex-col bg-base-100">
      <div className="flex items-center justify-between pt-4">
        <Logo scale={0.6} className="ml-4" />
        <Link to="/today" className="btn btn-ghost ld-label min-h-11">Back to the game</Link>
      </div>
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-sm bg-base-200 p-6">
          <Outlet />
        </div>
      </main>
    </SafeAreaView>
  )
}

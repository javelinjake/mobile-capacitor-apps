import { useRouteTitle } from '@ld/app-kit/router'
import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { NativeRuntime } from '@/app/NativeRuntime'
import { UpdatePrompt } from '@/app/UpdatePrompt'

export function RootLayout() {
  const title = useRouteTitle('One Lap')
  useEffect(() => {
    document.title = title === 'One Lap' ? title : `${title}, One Lap`
  }, [title])

  return (
    <>
      <NativeRuntime />
      <Outlet />
      <UpdatePrompt />
    </>
  )
}

import { useLocation, useNavigate } from 'react-router'

/** Back the way they came, or home for somebody who opened the app from a link. */
export function useGoBack(home = '/') {
  const navigate = useNavigate()
  const { key } = useLocation()
  return () => {
    if (key === 'default')
      void navigate(home, { replace: true })
    else
      void navigate(-1)
  }
}

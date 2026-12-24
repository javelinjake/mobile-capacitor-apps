import { useNavigate } from 'react-router'

/** Back to where they came from, or home if this is the first screen they opened. */
export function useGoBack(): () => void {
  const navigate = useNavigate()
  return () => {
    // react-router numbers the entries it made. 0 is the page the app opened on, so there is nothing behind it.
    const { idx } = (window.history.state ?? {}) as { idx?: number }
    void (idx ? navigate(-1) : navigate('/', { replace: true }))
  }
}

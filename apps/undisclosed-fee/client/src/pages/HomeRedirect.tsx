import { Navigate } from 'react-router'
import { DEFAULT_ROUTE } from '../config/client'

export function HomeRedirect() {
  return <Navigate to={DEFAULT_ROUTE} replace />
}

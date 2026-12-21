import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { App } from '@/App'
import '@/assets/base.css'

const root = document.getElementById('root')

if (!root)
  throw new Error('Missing #root')

// One route for every path: the tab bar samples link to /, /leagues and /profile and stay on this page.
const router = createBrowserRouter([{ path: '*', element: <App /> }])

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)

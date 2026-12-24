import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/assets/base.css'

const root = document.getElementById('root')
if (!root)
  throw new Error('Missing Little Fixing root')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

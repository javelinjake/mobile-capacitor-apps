import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Opening } from '@/app/Opening'
import '@/assets/first.css'

const root = document.getElementById('root')
if (!root)
  throw new Error('Missing Little Fixing root')

createRoot(root).render(
  <StrictMode>
    <Opening />
  </StrictMode>,
)

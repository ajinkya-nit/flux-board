import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Clerk } from '@clerk/clerk-js'
import { ClerkProvider } from '@clerk/react'
import { ui } from '@clerk/ui'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ClerkProvider
        Clerk={Clerk}
        publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
        ui={ui}
        afterSignOutUrl="/"
      >
        <App />
      </ClerkProvider>
    </BrowserRouter>
  </StrictMode>,
)

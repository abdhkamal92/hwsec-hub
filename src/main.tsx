import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { initAi } from './lib/ai'
import { installSignInReturn } from './lib/googleSignIn'
import '@fontsource-variable/space-grotesk'
import './index.css'

// Ask the browser/WebView not to evict IndexedDB (library PDFs, progress) under storage pressure.
navigator.storage?.persist?.().catch(() => {})

installSignInReturn()

initAi().finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)

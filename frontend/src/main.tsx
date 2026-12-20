import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import '@fontsource-variable/inter/wght.css'
// Devanagari faces: unicode-range subsets, so they download only when Hindi text is on screen.
import '@fontsource/tiro-devanagari-hindi/devanagari-400.css'
import '@fontsource/tiro-devanagari-hindi/devanagari-400-italic.css'
import '@fontsource-variable/noto-sans-devanagari/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LangProvider } from './i18n'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </StrictMode>,
)

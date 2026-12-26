import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/600.css'
import './styles/tokens.css'
import './styles/app.css'
import './styles/figure.css'
import { App } from './App'
import { applyTheme, readTheme } from './theme'

applyTheme(readTheme())
// Tarayıcı yer açmak için kayıtları silmesin; desteklenmiyorsa sorun değil.
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

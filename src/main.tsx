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
import { startPush } from './push'
import { startRouter } from './router'
import { keepViewportFull } from './viewport'
import { applyTheme, readTheme } from './theme'

applyTheme(readTheme())
startRouter()
keepViewportFull()
startPush()
// Tarayıcı yer açmak için kayıtları silmesin; desteklenmiyorsa sorun değil.
void navigator.storage?.persist?.()

// iPhone, sayfadaki yakınlaştırma yasağını tek başına dinlemeyebilir; hareket burada da durdurulur.
document.addEventListener('gesturestart', (e) => e.preventDefault())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

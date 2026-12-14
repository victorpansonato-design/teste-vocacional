import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { aquecerOrbes } from './components/orbe/Orbe'
import { audio } from './voz/audio'
import { iniciarViewport } from './lib/viewport'

iniciarViewport()

if (import.meta.env.DEV || location.search.includes('medir')) void import('./dev/amostrador')

// Trabalho pesado só no carregamento, nunca numa transição:
// compila o shader do orbe (reserva de canvases) e cria o áudio já pausado.
setTimeout(() => {
  aquecerOrbes()
  audio.preparar()
}, 0)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

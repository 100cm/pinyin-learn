import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/andika/latin-400.css'
import '@fontsource/andika/latin-ext-400.css'
import '@fontsource/andika/latin-700.css'
import '@fontsource/andika/latin-ext-700.css'
import './styles/base.css'
import './styles/components.css'
import './styles/screens.css'
import './styles/games.css'
import './styles/pet.css'
import './styles/meta.css'
import { installAudioUnlock } from './lib/audio'
import App from './App.tsx'

installAudioUnlock()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

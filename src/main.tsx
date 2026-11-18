import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App'
import { startOffline } from './services/offline'
import './styles.css'
import './styles/typography.css'
import './styles/immersive.css'
import './styles/components.css'

const root = document.getElementById('root')
if (!root) throw new Error('Application root missing')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
startOffline()

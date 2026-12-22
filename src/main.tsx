import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import escudo from './assets/images/logo_solo.webp'
import escudoBlanco from './assets/images/logo_solo_blanco.png'

// La pestaña puede tener un tema diferente al fondo de la página.
const temaOscuro = window.matchMedia('(prefers-color-scheme: dark)')
function actualizarIcono() {
  const icono = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (icono) icono.href = temaOscuro.matches ? escudoBlanco : escudo
}
actualizarIcono()
temaOscuro.addEventListener('change', actualizarIcono)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

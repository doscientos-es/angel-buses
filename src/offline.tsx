import { RouterProvider } from '@tanstack/react-router'
import { createRoot } from 'react-dom/client'

import { getRouter } from './router'

import './styles.css'

const root = document.querySelector('#root')
if (!root) throw new Error('No se encontró el contenedor de la demo.')
const offline = window.location.protocol === 'file:'
createRoot(root).render(<RouterProvider router={getRouter({ offline })} />)

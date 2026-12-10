import { ToastProvider, Toaster } from '@doscientos/ui'
import {
  createRootRoute,
  HeadContent,
  Navigate,
  Outlet,
  Scripts,
  useLocation,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { Shell } from '@/app/ui/shell'
import { canOpen, DemoAuthProvider, useDemoAuth } from '@/features/access'
import { ExpensesProvider } from '@/features/expenses'
import { findStoredDriver, WorkspaceProvider } from '@/features/operations'

import stylesheet from '../styles.css?url'

const portable = import.meta.env.MODE === 'offline'
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Torres Bus' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
    links: [{ rel: 'stylesheet', href: stylesheet }],
  }),
  ...(portable ? {} : { shellComponent: Document }),
  component: App,
  notFoundComponent: () => <p className="text-sm">No se encontró esta pantalla.</p>,
})

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function AccountGate() {
  const { account } = useDemoAuth()
  const { pathname } = useLocation()
  if (pathname === '/login') return <Outlet />
  if (account === undefined)
    return (
      <p className="sr-only" role="status">
        Abriendo espacio de trabajo
      </p>
    )
  if (!account) return <Navigate to="/login" replace />
  if (!canOpen(account, pathname)) return <Navigate to={account.home} replace />
  return (
    <Shell>
      <Outlet />
    </Shell>
  )
}

function App() {
  return (
    <DemoAuthProvider findDriver={findStoredDriver}>
      <WorkspaceProvider>
        <ExpensesProvider>
          <ToastProvider>
            <AccountGate />
            <Toaster position="bottom-right" />
          </ToastProvider>
        </ExpensesProvider>
      </WorkspaceProvider>
    </DemoAuthProvider>
  )
}

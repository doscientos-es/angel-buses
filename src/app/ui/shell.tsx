import {
  AppShell,
  AppShellSidebar,
  AppShellSidebarHeader,
  AppShellSidebarContent,
  AppShellSidebarFooter,
  AppShellMain,
  Avatar,
  AvatarFallback,
  Button,
  FormDialog,
} from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import {
  CalendarDays,
  FileText,
  Inbox,
  ReceiptText,
  RotateCcw,
  Smartphone,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { canOpen, initials, roles, useDemoAuth } from '@/features/access'
import { useExpenses } from '@/features/expenses'
import { useWorkspace } from '@/features/operations'

const sections = [
  { to: '/', name: 'Solicitudes', icon: Inbox },
  { to: '/clientes', name: 'Clientes', icon: UserRound },
  { to: '/trafico', name: 'Tráfico', icon: CalendarDays },
  { to: '/facturacion', name: 'Facturación', icon: FileText },
  { to: '/conductor', name: 'Conductor', icon: Smartphone },
  { to: '/gastos', name: 'Gastos', icon: ReceiptText },
  { to: '/recursos', name: 'Recursos', icon: UsersRound },
] as const

function Brand({ home }: { home: (typeof sections)[number]['to'] }) {
  return (
    <Link
      to={home}
      className="text-foreground block rounded-md text-lg font-extrabold tracking-tighter"
    >
      Torres Bus
    </Link>
  )
}
function Navigation({ mobile }: { mobile?: boolean }) {
  const { account } = useDemoAuth()
  if (!account) return null
  return (
    <nav
      aria-label="Módulos"
      className={mobile ? 'flex gap-0.5 overflow-x-auto px-1.5' : 'grid gap-0.5'}
    >
      {sections
        .filter(({ to }) => canOpen(account, to))
        .map(({ to, name, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === '/', includeSearch: false }}
            activeProps={{ 'aria-current': 'page' }}
            className={
              mobile
                ? 'app-nav-link text-muted-foreground flex min-h-11 min-w-16 flex-1 flex-col items-center justify-center gap-1 rounded px-0.5 text-[10px] font-semibold'
                : 'app-nav-link text-muted-foreground hover:bg-muted hover:text-foreground flex min-h-8 items-center gap-2 rounded-md px-2.5 text-xs font-semibold'
            }
          >
            <Icon aria-hidden="true" className="app-nav-icon shrink-0" size={16} />
            <span className="max-w-full truncate">
              {mobile && to === '/facturacion' ? 'Facturas' : name}
            </span>
          </Link>
        ))}
    </nav>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { workspace, persistent, reset } = useWorkspace()
  const { reset: resetExpenses } = useExpenses()
  const { account } = useDemoAuth()
  const [resetOpen, setResetOpen] = useState(false)
  if (!account) return null
  const pending = workspace.services.filter((item) => item.stage === 'new').length
  return (
    <AppShell className="torres-shell bg-canvas min-h-dvh">
      <a
        href="#main-demo"
        className="focus:bg-background sr-only z-50 focus:not-sr-only focus:absolute focus:p-3"
      >
        Saltar al contenido
      </a>
      <AppShellSidebar className="torres-sidebar no-print border-border bg-background hidden min-h-0 w-[208px] shrink-0 border-r md:flex">
        <AppShellSidebarHeader className="shrink-0 px-3.5 pt-4 pb-3">
          <Brand home={account.home} />
        </AppShellSidebarHeader>
        <AppShellSidebarContent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5">
          <Navigation />
        </AppShellSidebarContent>
        <AppShellSidebarFooter className="border-border shrink-0 border-t p-2.5">
          <Link
            to="/login"
            aria-label="Cambiar cuenta"
            className="hover:bg-muted flex min-h-11 items-center gap-2 rounded-md px-1.5 py-1 text-xs"
          >
            <Avatar size="sm">
              <AvatarFallback className="bg-accent text-accent-foreground font-bold">
                {initials(account.name)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{account.name}</span>
              <span className="text-muted-foreground">{roles[account.role]}</span>
            </span>
          </Link>
          {account.role === 'admin' ? (
            <Button
              size="sm"
              variant="ghost"
              className="mt-1 justify-start"
              onPress={() => setResetOpen(true)}
            >
              <RotateCcw aria-hidden="true" size={14} /> Restaurar datos
            </Button>
          ) : null}
        </AppShellSidebarFooter>
      </AppShellSidebar>
      <AppShellMain className="torres-main min-w-0 flex-1">
        <header className="no-print border-border bg-background border-b md:hidden">
          <div className="flex min-h-11 items-center justify-between gap-2 px-3 sm:px-4">
            <Brand home={account.home} />
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/login"
                aria-label="Cambiar cuenta"
                className="text-muted-foreground rounded px-2 py-1 text-xs font-semibold md:hidden"
              >
                {initials(account.name)}
              </Link>
              {pending > 0 && canOpen(account, '/') ? (
                <Link
                  to="/"
                  search={{ estado: 'new' }}
                  className="text-muted-foreground hover:text-primary hidden rounded text-xs font-semibold sm:inline"
                >
                  {pending} por revisar
                </Link>
              ) : null}
            </div>
          </div>
        </header>
        <div id="main-demo" className="workspace-content px-3 pt-3 pb-20 md:px-5 md:pt-4 md:pb-7">
          {!persistent ? (
            <p role="status" className="text-muted-foreground mb-4 text-sm">
              Este navegador no guarda los cambios al cerrar.
            </p>
          ) : null}
          {children}
        </div>
      </AppShellMain>
      <div className="torres-mobile-nav no-print border-border bg-background fixed inset-x-0 bottom-0 z-30 border-t pt-1 md:hidden">
        <Navigation mobile />
      </div>
      <FormDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Restaurar datos de ejemplo"
        cancelLabel="Cancelar"
        submitLabel="Restaurar"
        onSubmit={() => {
          reset()
          resetExpenses()
          setResetOpen(false)
        }}
      >
        <p className="text-muted-foreground text-sm">
          Se perderán los cambios guardados en este navegador.
        </p>
      </FormDialog>
    </AppShell>
  )
}

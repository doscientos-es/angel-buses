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
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  FormDialog,
  toast,
} from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import {
  CalendarDays,
  ChevronsUpDown,
  FileText,
  Inbox,
  KeyRound,
  LogOut,
  ReceiptText,
  RotateCcw,
  Smartphone,
  UsersRound,
} from 'lucide-react'
import { useState, type ReactElement, type ReactNode } from 'react'

import logo from '@/assets/torres-bus-logo.webp'
import { canOpen, initials, roles, useDemoAuth } from '@/features/access'
import { useExpenses } from '@/features/expenses'
import { useWorkspace } from '@/features/operations'

const sections = [
  { to: '/', name: 'Solicitudes', icon: Inbox, sector: 'clients' },
  { to: '/trafico', name: 'Tráfico', icon: CalendarDays, sector: 'operations' },
  { to: '/facturacion', name: 'Facturación', icon: FileText, sector: 'clients' },
  { to: '/conductor', name: 'Conductor', icon: Smartphone, sector: 'operations' },
  { to: '/gastos', name: 'Gastos', icon: ReceiptText, sector: 'management' },
  { to: '/recursos', name: 'Recursos', icon: UsersRound, sector: 'management' },
] as const
/** Sectores de la barra lateral de escritorio, en este orden. */
const sectors = [
  { id: 'clients', label: 'Clientes' },
  { id: 'operations', label: 'Operaciones' },
  { id: 'management', label: 'Gestión' },
] as const

function Brand({
  home,
  small = false,
}: {
  home: (typeof sections)[number]['to']
  small?: boolean
}) {
  return (
    <Link
      to={home}
      className="focus-visible:ring-ring block w-fit rounded-md outline-none focus-visible:ring-2"
    >
      <img
        src={logo}
        alt="Torres Bus · Alquiler de Autocares y Minibuses"
        width={157}
        height={53}
        className={small ? 'h-10 w-auto' : 'h-14 w-auto'}
      />
    </Link>
  )
}
/**
 * Menú del perfil. En la demo solo «Cerrar sesión» hace algo: vuelve a la pantalla de
 * acceso. «Cambiar contraseña» se muestra pero aún no está disponible.
 */
function ProfileMenu({
  trigger,
  placement,
}: {
  trigger: ReactElement
  placement: 'top start' | 'bottom end'
}) {
  const { account, select } = useDemoAuth()
  if (!account) return null
  return (
    <DropdownMenu
      trigger={trigger}
      placement={placement}
      aria-label="Opciones de la cuenta"
      className="min-w-56"
    >
      <DropdownMenuLabel>
        <span className="block truncate text-sm font-semibold">{account.name}</span>
        <span className="text-muted-foreground block text-xs font-normal">
          {roles[account.role]}
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onAction={() =>
          toast({
            title: 'Cambiar contraseña',
            description: 'Esta opción aún no está disponible en la demo.',
          })
        }
      >
        <KeyRound size={15} aria-hidden="true" /> Cambiar contraseña
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" onAction={() => select(null)}>
        <LogOut size={15} aria-hidden="true" /> Cerrar sesión
      </DropdownMenuItem>
    </DropdownMenu>
  )
}

function Navigation({ mobile }: { mobile?: boolean }) {
  const { account } = useDemoAuth()
  if (!account) return null
  const visible = sections.filter(({ to }) => canOpen(account, to))
  const link = ({ to, name, icon: Icon }: (typeof sections)[number]) => (
    <Link
      key={to}
      to={to}
      activeOptions={{ exact: to === '/', includeSearch: false }}
      activeProps={{ 'aria-current': 'page' }}
      className={
        mobile
          ? 'app-nav-link text-muted-foreground flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded px-0.5 text-[10px] font-semibold'
          : 'app-nav-link app-nav-link-side text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring relative flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium outline-none focus-visible:ring-2'
      }
    >
      <Icon aria-hidden="true" className="app-nav-icon shrink-0" size={16} />
      <span className="max-w-full truncate">
        {mobile && to === '/facturacion' ? 'Facturas' : name}
      </span>
    </Link>
  )
  if (mobile)
    return (
      <nav aria-label="Módulos" className="grid auto-cols-fr grid-flow-col gap-0.5 px-1.5">
        {visible.map(link)}
      </nav>
    )
  // Escritorio: módulos agrupados por sector; los sectores sin módulos visibles no se muestran.
  return (
    <nav aria-label="Módulos" className="grid gap-4">
      {sectors.map(({ id, label }) => {
        const items = visible.filter((item) => item.sector === id)
        if (!items.length) return null
        return (
          <div key={id} className="grid gap-0.5" role="group" aria-labelledby={'sector-' + id}>
            <p
              id={'sector-' + id}
              className="text-muted-foreground mb-1 px-3 text-[11px] font-semibold tracking-wider uppercase"
            >
              {label}
            </p>
            {items.map(link)}
          </div>
        )
      })}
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
      <AppShellSidebar className="torres-sidebar no-print border-border bg-background hidden min-h-0 w-[216px] shrink-0 border-r md:flex">
        <AppShellSidebarHeader className="shrink-0 px-4 pt-4 pb-3">
          <Brand home={account.home} />
        </AppShellSidebarHeader>
        <AppShellSidebarContent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3">
          <Navigation />
        </AppShellSidebarContent>
        <AppShellSidebarFooter className="border-border shrink-0 border-t p-3">
          <ProfileMenu
            placement="top start"
            trigger={
              <Button
                variant="ghost"
                aria-label={'Perfil de ' + account.name}
                className="border-border hover:bg-muted h-auto min-h-12 w-full justify-start gap-2.5 rounded-lg border px-2 py-1.5 text-left text-xs font-normal"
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
                <ChevronsUpDown
                  size={14}
                  aria-hidden="true"
                  className="text-muted-foreground ml-auto shrink-0"
                />
              </Button>
            }
          />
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
          <div className="flex min-h-16 items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
            <Brand home={account.home} small />
            <div className="flex shrink-0 items-center gap-2">
              {pending > 0 && canOpen(account, '/') ? (
                <Link
                  to="/"
                  search={{ estado: 'new' }}
                  aria-label={pending + ' solicitudes por revisar'}
                  className="bg-primary/10 text-primary hover:bg-primary/15 focus-visible:ring-ring inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="bg-primary text-primary-foreground grid size-6 place-items-center rounded-full text-[11px] tabular-nums">
                    {pending}
                  </span>
                  por revisar
                </Link>
              ) : null}
              <ProfileMenu
                placement="bottom end"
                trigger={
                  <Button
                    variant="ghost"
                    aria-label={'Perfil de ' + account.name}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground aria-expanded:bg-primary/90 aria-expanded:text-primary-foreground !size-10 !min-h-10 !min-w-10 shrink-0 rounded-full border-0 p-0 text-xs font-bold shadow-sm"
                  >
                    {initials(account.name)}
                  </Button>
                }
              />
            </div>
          </div>
        </header>
        <div id="main-demo" className="workspace-content px-3 pt-3 pb-6 md:px-5 md:pt-4 md:pb-7">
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

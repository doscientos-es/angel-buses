import { Avatar, AvatarFallback, Button, Card, CardContent } from '@doscientos/ui'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, LogOut } from 'lucide-react'

import { useDemoAuth } from '../application/demo-auth'
import { accounts, driverAccount, initials, roles } from '../domain/accounts'

/** `drivers` son los conductores dados de alta en Recursos; cada uno tiene su cuenta. */
export function LoginPage({ drivers }: { drivers: { id: string; name: string }[] }) {
  const { account, select } = useDemoAuth()
  const navigate = useNavigate()
  return (
    <main className="mx-auto grid min-h-dvh max-w-[920px] content-center px-5 py-10 sm:px-8">
      <header className="border-border mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <strong className="text-foreground text-xl font-extrabold tracking-tighter">
          Torres Bus
        </strong>
        {account ? (
          <Button size="sm" variant="ghost" onPress={() => select(null)}>
            <LogOut aria-hidden="true" size={14} /> Cerrar sesión
          </Button>
        ) : null}
      </header>
      <h1 className="text-2xl font-bold tracking-tight sm:text-[30px]">Elige tu cuenta</h1>
      <p className="text-muted-foreground mt-2 text-sm">Entra en tu área de trabajo.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...accounts, ...drivers.map(driverAccount)].map((entry) => (
          <li key={entry.id} className="min-w-0">
            <Card
              variant="flat"
              className="border-border bg-background h-full gap-0 rounded-xl border py-0"
            >
              <CardContent className="flex h-full flex-col gap-3 p-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar size="default">
                    <AvatarFallback className="bg-accent text-accent-foreground font-bold">
                      {initials(entry.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold">{entry.name}</h2>
                    <p className="text-muted-foreground text-xs">{roles[entry.role]}</p>
                  </div>
                </div>
                <p className="text-muted-foreground grow text-xs leading-relaxed">{entry.detail}</p>
                <Button
                  size="sm"
                  variant={entry.role === 'admin' ? 'default' : 'outline'}
                  aria-label={'Entrar en ' + roles[entry.role] + ': ' + entry.name}
                  className="justify-between"
                  onPress={() => {
                    select(entry.id)
                    void navigate({ to: entry.home, replace: true })
                  }}
                >
                  {account?.id === entry.id ? 'Continuar' : 'Entrar'}{' '}
                  <ArrowRight size={15} aria-hidden="true" />
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </main>
  )
}

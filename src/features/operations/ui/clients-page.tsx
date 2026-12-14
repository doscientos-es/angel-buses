import { Button, Card, CardContent, SearchField } from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowRight, UserRound } from 'lucide-react'

import { useWorkspace } from '../application/workspace'
import { queryClients, type ClientsSearch } from '../domain/list-query'
import { ListPagination } from './operation-list-controls'
import { WorkspacePage } from './operation-primitives'

export function ClientsPage({
  search,
  onSearch,
}: {
  search: ClientsSearch
  onSearch: (next: ClientsSearch) => void
}) {
  const { workspace } = useWorkspace()
  const result = queryClients(workspace.services, search)
  const hasClients = workspace.services.some((service) => service.customer.trim())

  return (
    <WorkspacePage title="Clientes">
      <p className="text-muted-foreground text-sm">
        Clientes identificados en las solicitudes. Los nombres iguales se agrupan automáticamente.
      </p>
      <SearchField
        aria-label="Buscar clientes"
        placeholder="Buscar por nombre"
        className="w-full sm:max-w-xs"
        value={search.q ?? ''}
        onChange={(q) => onSearch({ q: q || undefined })}
      />
      <Card
        variant="flat"
        className="border-border bg-background min-w-0 gap-0 rounded-lg border py-0 shadow-none"
      >
        <CardContent className="p-0">
          <div className="border-border text-muted-foreground flex min-h-10 items-center justify-between border-b px-3 text-xs">
            <h2 className="flex items-center gap-1.5 font-semibold">
              <UserRound size={14} aria-hidden="true" /> Clientes
            </h2>
            <span aria-live="polite">
              {result.total} {result.total === 1 ? 'cliente' : 'clientes'}
            </span>
          </div>
          {result.rows.length ? (
            <ul className="divide-border divide-y" aria-label="Clientes">
              {result.rows.map((client) => (
                <li key={client.name}>
                  <Link
                    to="/"
                    search={{ q: client.name }}
                    aria-label={`Buscar solicitudes de ${client.name}`}
                    className="list-link hover:bg-muted/70 flex min-h-14 items-center justify-between gap-3 px-3 py-2"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{client.name}</span>
                      <span className="text-muted-foreground block text-xs">
                        {client.requests} {client.requests === 1 ? 'solicitud' : 'solicitudes'} ·{' '}
                        {client.bookings} {client.bookings === 1 ? 'reserva' : 'reservas'}
                      </span>
                    </span>
                    <ArrowRight
                      size={15}
                      aria-hidden="true"
                      className="text-muted-foreground shrink-0"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid justify-items-center gap-2 p-6 text-center text-sm">
              <p className="font-semibold">
                {hasClients ? 'No hay clientes con ese nombre' : 'Todavía no hay clientes'}
              </p>
              <p className="text-muted-foreground">
                {hasClients
                  ? 'Prueba con otra búsqueda.'
                  : 'Los clientes aparecerán al añadir solicitudes.'}
              </p>
              {hasClients ? (
                <Button size="sm" variant="ghost" onPress={() => onSearch({})}>
                  Limpiar búsqueda
                </Button>
              ) : (
                <Link to="/" className="text-primary font-semibold">
                  Ir a solicitudes
                </Link>
              )}
            </div>
          )}
          <ListPagination {...result} onPage={(pagina) => onSearch({ ...search, pagina })} />
        </CardContent>
      </Card>
    </WorkspacePage>
  )
}

import {
  Button,
  Card,
  CardContent,
  FormDialog,
  SearchField,
  SelectField,
  TextareaField,
  TextField,
} from '@doscientos/ui'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Inbox, Mail, MessageCircle, Phone, Plus, Globe2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'

import { simulateLatency } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import { type InboxSearch, queryRequests, requestOrders } from '../domain/list-query'
import { money, shortDate, type Channel } from '../domain/operations'
import { ListPagination, nextOrder, SortControl, SortField } from './operation-list-controls'
import { EmptyBlock, RouteLabel, StatusBadge, WorkspacePage } from './operation-primitives'
import { RequestDetail } from './request-detail'

const channels = [
  { id: 'Correo', label: 'Correo' },
  { id: 'WhatsApp', label: 'WhatsApp' },
  { id: 'Web', label: 'Web' },
  { id: 'Teléfono', label: 'Teléfono' },
] as const
const icons = { Correo: Mail, WhatsApp: MessageCircle, Web: Globe2, Teléfono: Phone }
const filters = [
  { id: undefined, label: 'Todas' },
  { id: 'new', label: 'Por revisar' },
  { id: 'quotes', label: 'Presupuestos' },
  { id: 'booked', label: 'Reservas' },
  { id: 'denied', label: 'Denegadas' },
] as const
export function InboxPage({
  search,
  onSearch,
  detail = false,
}: {
  search: InboxSearch
  onSearch: (next: InboxSearch) => void
  detail?: boolean
}) {
  const { workspace, add } = useWorkspace()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState(false)
  const [channel, setChannel] = useState<Channel>('Correo')
  const [formError, setFormError] = useState('')
  const [creating, setCreating] = useState(false)
  const createInFlight = useRef(false)
  const result = queryRequests(workspace.services, search)
  const { rows, total } = result
  const channelFilters = [{ id: '', label: 'Todos' }, ...channels]
  const applyOrder = (key: NonNullable<InboxSearch['orden']>) =>
    onSearch({ ...search, ref: undefined, ...nextOrder(search, key) })
  const count = workspace.services.filter((row) => row.stage === 'new').length

  async function create(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    if (createInFlight.current) return
    createInFlight.current = true
    setCreating(true)
    setFormError('')
    try {
      const customer = data.get('customer'),
        message = data.get('message')
      if (typeof customer !== 'string' || typeof message !== 'string') return
      await simulateLatency('server')
      const ref = add(customer, channel, message)
      setDialog(false)
      void navigate({ to: '/solicitudes/$ref', params: { ref } })
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'No se pudo añadir la solicitud.')
    } finally {
      createInFlight.current = false
      setCreating(false)
    }
  }

  if (detail) {
    const service = workspace.services.find((row) => row.reference === search.ref)
    return (
      <WorkspacePage
        title="Solicitud"
        detail
        actions={
          <Link
            to="/"
            search={{ ...search, ref: undefined }}
            className="text-primary text-sm font-semibold"
          >
            ← Volver a solicitudes
          </Link>
        }
      >
        {service ? (
          <RequestDetail service={service} />
        ) : (
          <EmptyBlock title="No se encontró la solicitud" />
        )}
      </WorkspacePage>
    )
  }

  return (
    <WorkspacePage
      title="Solicitudes"
      actions={
        <Button
          size="lg"
          onPress={() => {
            setChannel('Correo')
            setFormError('')
            setDialog(true)
          }}
        >
          <Plus size={16} aria-hidden="true" /> Nueva solicitud
        </Button>
      }
    >
      <div className="queue-toolbar no-print grid min-w-0 gap-2 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
        <nav
          className="grid min-w-0 grid-cols-3 gap-1 sm:flex sm:flex-wrap"
          aria-label="Filtrar solicitudes"
        >
          {filters.map(({ id, label }) => (
            <Link
              key={label}
              to="/"
              search={{ ...search, ref: undefined, estado: id, pagina: undefined }}
              aria-current={search.estado === id ? 'true' : undefined}
              className={
                'flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold sm:justify-start ' +
                (search.estado === id
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-muted')
              }
            >
              {label}
              {id === 'new' && count > 0 ? (
                <span className="bg-primary text-primary-foreground grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums">
                  {count}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="flex min-w-0 flex-wrap items-end gap-2">
          <SelectField
            label="Canal"
            aria-label="Filtrar solicitudes por canal"
            className="min-w-0 flex-1 sm:w-36"
            items={channelFilters}
            getItemKey={(item) => item.id}
            getItemLabel={(item) => item.label}
            value={search.canal ?? ''}
            onChange={(value) => {
              const canal = channels.find(({ id }) => id === value)?.id
              onSearch({ ...search, canal, ref: undefined, pagina: undefined })
            }}
          />
          <SortField
            state={search}
            options={requestOrders}
            defaultLabel="Recientes"
            onChange={(next) => onSearch({ ...search, ...next, ref: undefined })}
            className="min-w-0 flex-1 min-[1040px]:hidden"
          />
          <SearchField
            aria-label="Buscar solicitudes"
            placeholder="Cliente o referencia"
            className="order-first w-full min-w-0 sm:order-none sm:w-48"
            value={search.q ?? ''}
            onChange={(q) =>
              onSearch({ ...search, ref: undefined, q: q || undefined, pagina: undefined })
            }
          />
        </div>
      </div>
      <Card
        variant="flat"
        className="no-print border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0 shadow-none"
      >
        <CardContent className="p-0">
          <div className="border-border text-muted-foreground flex min-h-8 items-center justify-between border-b px-3 text-xs">
            <h2 className="flex items-center gap-1.5 font-semibold">
              <Inbox size={14} aria-hidden="true" /> Bandeja
            </h2>
            <span className="tabular-nums">
              {total} {total === 1 ? 'solicitud' : 'solicitudes'}
            </span>
          </div>
          <div
            aria-label="Ordenar solicitudes"
            className="request-grid border-border bg-muted/40 text-muted-foreground hidden items-center gap-3 border-b px-3 py-1.5 text-[11px] font-semibold min-[1040px]:grid"
          >
            {requestOrders.map(({ id, label }) => (
              <SortControl
                key={id}
                id={id}
                state={search}
                label={label}
                onOrder={applyOrder}
                align={id === 'importe' ? 'end' : 'start'}
              />
            ))}
            <span />
          </div>
          {rows.length ? (
            <ul className="divide-border divide-y" aria-label="Solicitudes">
              {rows.map((row) => {
                const Icon = icons[row.channel]
                return (
                  <li key={row.reference}>
                    <Link
                      to="/solicitudes/$ref"
                      params={{ ref: row.reference }}
                      search={{ ...search, ref: row.reference }}
                      className="request-grid list-link hover:bg-muted/70 grid min-h-12 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 px-3 py-1.5 min-[1040px]:gap-3"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon
                          aria-hidden="true"
                          size={15}
                          className="text-muted-foreground hidden shrink-0 sm:block"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] leading-5 font-semibold">
                            {row.customer}
                          </span>
                          <span className="text-muted-foreground block truncate text-[11px] leading-4">
                            {row.reference} · {row.channel}
                          </span>
                        </span>
                      </span>
                      <span className="text-muted-foreground hidden min-w-0 truncate text-xs min-[1040px]:block">
                        {row.trip.origin && row.trip.destination ? (
                          <RouteLabel trip={row.trip} />
                        ) : (
                          '—'
                        )}
                      </span>
                      <span className="text-muted-foreground hidden text-xs tabular-nums min-[1040px]:block">
                        {row.trip.date ? shortDate(row.trip.date) : '—'}
                      </span>
                      <span className="justify-self-end min-[1040px]:justify-self-start">
                        <StatusBadge stage={row.stage} />
                      </span>
                      <span className="text-muted-foreground hidden text-right text-xs tabular-nums min-[1040px]:block">
                        {row.quoteCents ? money(row.quoteCents) : '—'}
                      </span>
                      <ArrowRight
                        size={13}
                        aria-hidden="true"
                        className="text-muted-foreground hidden min-[1040px]:block"
                      />
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="grid justify-items-center gap-2 p-4 text-sm">
              <p className="text-muted-foreground">No hay solicitudes con esos filtros.</p>
              <Button size="sm" variant="ghost" onPress={() => onSearch({})}>
                Limpiar filtros
              </Button>
            </div>
          )}
          <ListPagination {...result} onPage={(pagina) => onSearch({ ...search, pagina })} />
        </CardContent>
      </Card>

      <FormDialog
        open={dialog}
        onOpenChange={setDialog}
        title="Nueva solicitud"
        submitLabel="Añadir a la bandeja"
        pendingLabel="Añadiendo…"
        isPending={creating}
        cancelLabel="Cancelar"
        onSubmit={(event) => void create(event)}
      >
        <TextField
          name="customer"
          label="Cliente o grupo"
          placeholder="P. ej. Centre Cultural del Litoral"
          description="Nombre con el que lo reconocerá todo el equipo."
          autoComplete="organization"
          required
          maxLength={100}
        />
        <SelectField
          label="Canal"
          items={channels}
          getItemKey={(item) => item.id}
          getItemLabel={(item) => item.label}
          value={channel}
          onChange={(value) => {
            const entry = channels.find((item) => item.id === value)
            if (entry) setChannel(entry.id)
          }}
        />
        <TextareaField
          name="message"
          label="Mensaje o notas de la llamada"
          placeholder="P. ej. Autocar para 46 personas el 18/12/2026, salida de Mataró a las 08:15 y regreso a las 18:30. Vamos a Girona."
          description="Pega el mensaje o resume la llamada. Cuantos más datos, mejor la extracción."
          required
          maxLength={1600}
        />
        {formError ? (
          <p role="alert" className="text-sm text-[#8e2533]">
            {formError}
          </p>
        ) : null}
      </FormDialog>
    </WorkspacePage>
  )
}

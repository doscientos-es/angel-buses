import {
  Badge,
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
import { useState, type FormEvent } from 'react'

import { useWorkspace } from '../application/workspace'
import { isBooked, money, shortDate, type Channel, type Service } from '../domain/operations'
import { simulateLatency } from '../infrastructure/latency'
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
export type InboxSearch = {
  ref?: string
  q?: string
  estado?: 'new' | 'quotes' | 'booked' | 'denied'
}

function matches(row: Service, search: InboxSearch) {
  const q = search.q?.trim().toLowerCase()
  if (
    q &&
    ![row.customer, row.reference, row.trip.origin, row.trip.destination, row.message]
      .join(' ')
      .toLowerCase()
      .includes(q)
  )
    return false
  if (search.estado === 'new') return row.stage === 'new'
  if (search.estado === 'quotes') return row.stage === 'draft' || row.stage === 'quoted'
  if (search.estado === 'booked') return isBooked(row)
  if (search.estado === 'denied') return row.stage === 'denied'
  return true
}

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
  const visible = workspace.services.filter((row) => matches(row, search))
  const count = workspace.services.filter((row) => row.stage === 'new').length

  async function create(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    if (creating) return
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
            search={{ q: search.q, estado: search.estado }}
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
          size="sm"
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
      <div className="queue-toolbar no-print grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center">
        <nav
          className="flex min-w-0 flex-nowrap gap-1 overflow-x-auto pb-0.5"
          aria-label="Filtrar solicitudes"
        >
          {filters.map(({ id, label }) => (
            <Link
              key={label}
              to="/"
              search={{ q: search.q, estado: id }}
              aria-current={search.estado === id ? 'true' : undefined}
              className={
                'flex min-h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-semibold ' +
                (search.estado === id
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-muted')
              }
            >
              {label}
              {id === 'new' && count > 0 ? (
                <Badge variant="outline" className="px-1 text-[10px]">
                  {count}
                </Badge>
              ) : null}
            </Link>
          ))}
        </nav>
        <SearchField
          aria-label="Buscar solicitudes"
          placeholder="Cliente o referencia"
          className="w-full min-w-0"
          value={search.q ?? ''}
          onChange={(q) => onSearch({ ...search, ref: undefined, q: q || undefined })}
        />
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
              {visible.length} {visible.length === 1 ? 'solicitud' : 'solicitudes'}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="request-grid border-border bg-muted/40 text-muted-foreground hidden items-center gap-3 border-b px-3 py-1.5 text-[11px] font-semibold min-[1040px]:grid"
          >
            <span>Cliente</span>
            <span>Trayecto</span>
            <span>Fecha</span>
            <span>Estado</span>
            <span className="text-right">Importe</span>
            <span />
          </div>
          {visible.length ? (
            <ul
              className="divide-border max-h-[calc(100dvh-180px)] divide-y overflow-auto overscroll-contain md:max-h-[calc(100dvh-130px)]"
              aria-label="Solicitudes"
            >
              {visible.map((row) => {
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

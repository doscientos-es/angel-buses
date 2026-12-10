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
import { Link } from '@tanstack/react-router'
import { ArrowRight, Inbox, Mail, MessageCircle, Phone, Plus, Globe2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { useWorkspace } from '../application/workspace'
import { isBooked, money, type Channel, type Service } from '../domain/operations'
import { EmptyBlock, StatusBadge, WorkspacePage } from './operation-primitives'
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
  const [dialog, setDialog] = useState(false)
  const [channel, setChannel] = useState<Channel>('Correo')
  const [formError, setFormError] = useState('')
  const visible = workspace.services.filter((row) => matches(row, search))
  const count = workspace.services.filter((row) => row.stage === 'new').length

  function create(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    try {
      const customer = data.get('customer'),
        message = data.get('message')
      if (typeof customer !== 'string' || typeof message !== 'string') return
      const ref = add(customer, channel, message)
      setDialog(false)
      onSearch({ ref })
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'No se pudo añadir la solicitud.')
    }
  }

  if (detail) {
    const service = workspace.services.find((row) => row.reference === search.ref)
    return (
      <WorkspacePage
        title="Solicitud"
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
      <div className="no-print grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-center">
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
                'flex min-h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ' +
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
          placeholder="Buscar cliente o referencia"
          className="w-full min-w-0"
          value={search.q ?? ''}
          onChange={(q) => onSearch({ ...search, ref: undefined, q: q || undefined })}
        />
      </div>
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(360px,0.9fr)_minmax(0,1.55fr)] print:block">
        <Card
          variant="flat"
          className="no-print min-w-0 gap-0 rounded-lg border-0 bg-transparent py-0 shadow-none"
        >
          <CardContent className="p-0">
            <div className="text-muted-foreground border-border flex items-center justify-between border-b px-3 py-2 text-xs">
              <span className="flex items-center gap-1.5 font-semibold">
                <Inbox size={14} aria-hidden="true" /> Bandeja
              </span>
              <span>{visible.length}</span>
            </div>
            {visible.length ? (
              <ul
                className="divide-border max-h-[42vh] divide-y overflow-auto overscroll-contain xl:max-h-[calc(100dvh-255px)]"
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
                        className="list-link hover:bg-muted/70 flex min-w-0 items-center gap-2 px-3 py-2.5"
                      >
                        <span className="border-border bg-background text-muted-foreground mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border">
                          <Icon aria-hidden="true" size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            {row.customer}
                          </span>
                          <span className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs">
                            <span>{row.reference}</span>
                            <span aria-hidden="true">·</span>
                            <span>{row.channel}</span>
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                            <StatusBadge stage={row.stage} />
                            {row.quoteCents ? (
                              <span className="text-muted-foreground text-[11px] tabular-nums">
                                {money(row.quoteCents)}
                              </span>
                            ) : null}
                          </span>
                        </span>
                        <ArrowRight
                          size={13}
                          aria-hidden="true"
                          className="text-muted-foreground mt-1 shrink-0"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground p-4 text-sm">
                No hay solicitudes con esos filtros.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <FormDialog
        open={dialog}
        onOpenChange={setDialog}
        title="Nueva solicitud"
        submitLabel="Añadir a la bandeja"
        cancelLabel="Cancelar"
        onSubmit={create}
      >
        <TextField
          name="customer"
          label="Cliente o grupo"
          placeholder="P. ej. Centre Cultural del Litoral"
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
          placeholder="Fecha, origen, destino, horarios y viajeros"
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

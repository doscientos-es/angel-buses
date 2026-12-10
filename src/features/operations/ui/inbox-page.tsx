import {
  Badge,
  Button,
  Card,
  CardContent,
  FormDialog,
  SelectField,
  TextareaField,
  TextField,
} from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Inbox, Mail, MessageCircle, Phone, Plus, Search, Globe2 } from 'lucide-react'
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
] as const
export type InboxSearch = { ref?: string; q?: string; estado?: 'new' | 'quotes' | 'booked' }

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
  return true
}

export function InboxPage({
  search,
  onSearch,
}: {
  search: InboxSearch
  onSearch: (next: InboxSearch) => void
}) {
  const { workspace, add } = useWorkspace()
  const [dialog, setDialog] = useState(false)
  const [channel, setChannel] = useState<Channel>('Correo')
  const [formError, setFormError] = useState('')
  const visible = workspace.services.filter((row) => matches(row, search))
  const selected = visible.find((row) => row.reference === search.ref) ?? visible[0]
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
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <nav className="flex min-w-0 flex-wrap gap-1" aria-label="Filtrar solicitudes">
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
        <div className="relative max-w-full min-w-0 sm:w-64">
          <Search
            size={15}
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-2.5 left-2.5 z-10"
          />
          <TextField
            label="Buscar solicitudes"
            placeholder="Buscar cliente o referencia"
            className="w-full [&_input]:pl-8 [&_label]:sr-only"
            value={search.q ?? ''}
            onChange={(q) => onSearch({ ...search, ref: undefined, q: q || undefined })}
          />
        </div>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[330px_minmax(0,1fr)] print:block">
        <Card
          variant="flat"
          className="no-print border-border bg-background min-w-0 gap-0 rounded-xl border py-0"
        >
          <CardContent className="p-0">
            <div className="text-muted-foreground border-border flex items-center justify-between border-b px-3 py-2.5 text-xs">
              <span className="flex items-center gap-1.5 font-semibold">
                <Inbox size={14} aria-hidden="true" /> Bandeja
              </span>
              <span>{visible.length}</span>
            </div>
            {visible.length ? (
              <ul
                className="divide-border max-h-60 divide-y overflow-auto overscroll-contain lg:max-h-[max(21rem,calc(100dvh-280px))]"
                aria-label="Solicitudes"
              >
                {visible.map((row) => {
                  const Icon = icons[row.channel]
                  const active = row.reference === selected?.reference
                  return (
                    <li key={row.reference}>
                      <Link
                        to="/"
                        search={{ ...search, ref: row.reference }}
                        className="list-link hover:bg-muted/70 flex min-w-0 items-start gap-2.5 px-3 py-3"
                        data-selected={active}
                        aria-current={active ? 'true' : undefined}
                      >
                        <span className="border-border bg-background text-muted-foreground mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border">
                          <Icon aria-hidden="true" size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-bold">
                            {row.customer}
                          </span>
                          <span className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px]">
                            <span>{row.reference}</span>
                            <span aria-hidden="true">·</span>
                            <span>{row.channel}</span>
                          </span>
                          <span className="mt-2 flex flex-wrap items-center justify-between gap-1">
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
        {selected ? (
          <RequestDetail key={selected.reference} service={selected} />
        ) : (
          <EmptyBlock title="No hay solicitudes que mostrar" />
        )}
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

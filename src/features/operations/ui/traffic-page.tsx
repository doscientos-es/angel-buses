import { Button, Card, CardContent, Dialog, SearchField, SelectField } from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowRight, BusFront, CalendarDays, Clock3, Sparkles, Users } from 'lucide-react'
import { useState } from 'react'

import { canOpen, useDemoAuth } from '@/features/access'

import { useResources, useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import {
  assignmentIssue,
  isBooked,
  shortDate,
  suggestAssignment,
  type Service,
} from '../domain/operations'
import { EmptyBlock, RouteLabel, StatusBadge, WorkspacePage } from './operation-primitives'

function ResourceCard({ service, services }: { service: Service; services: Service[] }) {
  const [vehicleId, setVehicle] = useState(service.vehicleId ?? '')
  const [driverId, setDriver] = useState(service.driverId ?? '')
  const [notice, setNotice] = useState('')
  const { run, error, pending } = useServiceAction(service.reference)
  const { account } = useDemoAuth()
  const published = service.stage === 'published'
  const assigned = service.stage === 'assigned'
  const changed = vehicleId !== service.vehicleId || driverId !== service.driverId
  const canPublish = assigned && !changed
  const resources = useResources()
  const vehicle = resources.vehicles.find((item) => item.id === service.vehicleId)
  const driver = resources.drivers.find((item) => item.id === service.driverId)
  const conflict =
    vehicleId && driverId
      ? assignmentIssue(service, services, vehicleId, driverId, resources)
      : null
  function suggest() {
    const pair = suggestAssignment(service, services, resources)
    if (!pair) {
      setNotice('No hay una combinación disponible para este horario y capacidad.')
      return
    }
    setVehicle(pair.vehicleId)
    setDriver(pair.driverId)
    setNotice('Sugerencia preparada. Comprueba los recursos antes de guardarlos.')
  }

  return (
    <Card
      variant="flat"
      className="border-border bg-background min-w-0 gap-0 rounded-xl border py-0"
    >
      <CardContent className="grid gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-muted-foreground text-[11px] font-semibold">{service.reference}</p>
            <h2 className="mt-1 text-lg font-bold tracking-tight">{service.customer}</h2>
          </div>
          <StatusBadge stage={service.stage} />
        </div>
        <dl className="bg-muted/70 grid gap-2 rounded-lg p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground text-xs">Trayecto</dt>
            <dd className="mt-1 font-semibold">
              <RouteLabel trip={service.trip} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Hora y viajeros</dt>
            <dd className="mt-1 text-[13px]">
              {shortDate(service.trip.date)} · {service.trip.departure}–{service.trip.arrival} ·{' '}
              {service.trip.passengers} viajeros
            </dd>
          </div>
        </dl>
        {!published ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Asignación</h3>
              <Button size="sm" variant="outline" onPress={suggest}>
                <Sparkles size={15} aria-hidden="true" /> Sugerir asignación
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label="Vehículo"
                placeholder="Elige un vehículo"
                items={resources.vehicles}
                getItemKey={(v) => v.id}
                getItemLabel={(v) => v.name + ' · ' + v.seats + ' plazas'}
                value={vehicleId}
                onChange={(value) => {
                  setVehicle(typeof value === 'string' ? value : '')
                  setNotice('')
                }}
              />
              <SelectField
                label="Conductor"
                placeholder="Elige un conductor"
                items={resources.drivers}
                getItemKey={(v) => v.id}
                getItemLabel={(v) => v.name}
                value={driverId}
                onChange={(value) => {
                  setDriver(typeof value === 'string' ? value : '')
                  setNotice('')
                }}
              />
            </div>
            {notice ? (
              <p role="status" className="text-muted-foreground text-xs">
                {notice}
              </p>
            ) : null}
            {conflict || error ? (
              <p role="alert" className="text-sm text-[#8e2533]">
                {conflict || error}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                isPending={pending}
                pendingLabel="Guardando…"
                isDisabled={!vehicleId || !driverId || !!conflict || (!changed && assigned)}
                onPress={() => {
                  void run({ kind: 'assign', vehicleId, driverId }).then(
                    (saved) => saved && setNotice('Asignación guardada. Aún no está publicada.'),
                  )
                }}
              >
                Guardar asignación
              </Button>
              <Button
                size="sm"
                variant={canPublish ? 'default' : 'outline'}
                isPending={pending}
                pendingLabel="Publicando…"
                isDisabled={!canPublish || !!conflict}
                onPress={() => void run({ kind: 'publish' })}
              >
                Publicar al conductor
              </Button>
              {assigned ? (
                <Button
                  size="sm"
                  variant="ghost"
                  isDisabled={pending}
                  onPress={() => void run({ kind: 'unassign' })}
                >
                  Liberar asignación
                </Button>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <span className="flex items-center gap-2">
                <BusFront aria-hidden="true" size={18} />
                {vehicle?.name}
              </span>
              <span className="flex items-center gap-2">
                <Users aria-hidden="true" size={18} />
                {driver?.name}
              </span>
            </div>
            {error ? (
              <p role="alert" className="text-sm text-[#8e2533]">
                {error}
              </p>
            ) : null}
            <div className="border-border flex flex-wrap items-center gap-3 border-t pt-3">
              {service.invoices.length === 0 ? (
                <Button
                  size="sm"
                  variant="outline"
                  isPending={pending}
                  pendingLabel="Liberando…"
                  onPress={() => void run({ kind: 'unassign' })}
                >
                  Retirar y liberar asignación
                </Button>
              ) : null}
              {account && canOpen(account, '/conductor') ? (
                <Link
                  to="/conductor"
                  search={{ conductor: service.driverId }}
                  className="text-primary flex items-center gap-1 rounded text-sm font-semibold"
                >
                  Vista del conductor <ArrowRight aria-hidden="true" size={15} />
                </Link>
              ) : null}
              {account && canOpen(account, '/facturacion') ? (
                <Link
                  to="/facturacion"
                  search={{ ref: service.reference }}
                  className="text-primary flex items-center gap-1 rounded text-sm font-semibold"
                >
                  Abrir en Facturación <ArrowRight aria-hidden="true" size={15} />
                </Link>
              ) : (
                <p className="text-muted-foreground text-xs">
                  El servicio ya está en la cola de Facturación.
                </p>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
type TrafficSearch = {
  ref?: string
  fecha?: string
  q?: string
  estado?: 'all' | 'pending' | 'assigned' | 'published'
}
export function TrafficPage({
  refId,
  date,
  query,
  stage,
  onSearch,
}: {
  refId?: string
  date?: string
  query?: string
  stage?: TrafficSearch['estado']
  onSearch: (next: TrafficSearch) => void
}) {
  const { workspace } = useWorkspace()
  const booked = workspace.services
    .filter(isBooked)
    .sort((a, b) => (a.trip.date + a.trip.departure).localeCompare(b.trip.date + b.trip.departure))
  const dates = [...new Set(booked.map((s) => s.trip.date))]
  const focus = booked.find((s) => s.reference === refId)
  const selection = date ?? focus?.trip.date ?? dates[0]
  const q = query?.trim().toLowerCase()
  const visible = booked.filter((s) => {
    if (s.trip.date !== selection) return false
    if (stage === 'pending' && s.stage !== 'booked') return false
    if (stage === 'assigned' && s.stage !== 'assigned') return false
    if (stage === 'published' && s.stage !== 'published') return false
    return (
      !q ||
      [
        s.customer,
        s.reference,
        s.trip.origin,
        s.trip.destination,
        s.driverId ?? '',
        s.vehicleId ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  })
  return (
    <WorkspacePage title="Tráfico">
      <nav
        className="flex max-w-full items-center gap-1 overflow-x-auto"
        aria-label="Fecha de planificación"
      >
        <CalendarDays size={17} aria-hidden="true" className="text-muted-foreground" />
        {dates.map((day) => (
          <Link
            key={day}
            to="/trafico"
            search={{ fecha: day, q: query, estado: stage }}
            className={
              'min-h-8 shrink-0 rounded-md px-2 py-1.5 text-xs font-semibold ' +
              (day === selection
                ? 'bg-accent text-accent-foreground'
                : 'bg-background text-muted-foreground hover:bg-muted')
            }
          >
            {shortDate(day)}
          </Link>
        ))}
      </nav>
      <div className="no-print flex flex-wrap items-end gap-2">
        <SelectField
          label="Estado"
          aria-label="Filtrar tráfico por estado"
          className="min-w-0 sm:w-44"
          items={[
            { id: 'all', label: 'Todos los estados' },
            { id: 'pending', label: 'Pendiente de asignar' },
            { id: 'assigned', label: 'Asignado' },
            { id: 'published', label: 'Publicado' },
          ]}
          getItemKey={(item) => item.id}
          getItemLabel={(item) => item.label}
          value={stage ?? 'all'}
          onChange={(value) =>
            onSearch({
              estado: typeof value === 'string' ? (value as TrafficSearch['estado']) : 'all',
              ref: undefined,
            })
          }
        />
        <SearchField
          aria-label="Buscar servicios de tráfico"
          placeholder="Cliente o trayecto"
          className="w-full min-w-0 sm:w-56"
          value={query ?? ''}
          onChange={(q) => onSearch({ q: q || undefined, ref: undefined })}
        />
      </div>
      <Card
        variant="flat"
        className="border-border bg-background min-w-0 gap-0 rounded-xl border py-0"
      >
        <CardContent className="p-0">
          <h2 className="border-border text-muted-foreground border-b px-4 py-2.5 text-xs font-semibold">
            Servicios del día · {visible.length}
          </h2>
          {visible.length ? (
            <ul className="divide-border divide-y">
              {visible.map((row) => (
                <li key={row.reference}>
                  <Link
                    to="/trafico"
                    search={{ ref: row.reference, fecha: selection, q: query, estado: stage }}
                    className="list-link hover:bg-muted/50 grid w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 text-left sm:grid-cols-[68px_minmax(0,1fr)_auto]"
                  >
                    <span className="text-muted-foreground flex items-center gap-2 text-sm font-semibold tabular-nums">
                      <Clock3 size={15} aria-hidden="true" />
                      {row.trip.departure}
                    </span>
                    <span className="grid min-w-0 gap-1">
                      <span className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold">{row.customer}</span>
                        <span className="text-muted-foreground text-xs">{row.reference}</span>
                      </span>
                      <span className="text-muted-foreground truncate text-xs">
                        <RouteLabel trip={row.trip} />
                        {' · '}
                        {row.trip.passengers} viajeros
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusBadge stage={row.stage} />
                      <ArrowRight size={16} aria-hidden="true" className="text-muted-foreground" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground p-4 text-sm">No hay servicios en este día.</p>
          )}
        </CardContent>
      </Card>
      <Dialog
        open={!!focus}
        onOpenChange={(open) => {
          if (!open) onSearch({ ref: undefined })
        }}
        title={focus ? `${focus.customer} · ${focus.reference}` : 'Servicio'}
        description={
          focus
            ? `${shortDate(focus.trip.date)} · ${focus.trip.departure} · ${focus.trip.origin} → ${focus.trip.destination}`
            : undefined
        }
        size="lg"
        isDismissable
      >
        {focus ? (
          <ResourceCard key={focus.reference + focus.stage} service={focus} services={booked} />
        ) : null}
      </Dialog>
      {!booked.length ? <EmptyBlock title="Confirma una reserva para planificarla" /> : null}
    </WorkspacePage>
  )
}

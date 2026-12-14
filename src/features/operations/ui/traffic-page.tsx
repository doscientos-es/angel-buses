import { Button, Card, CardContent, Dialog, SearchField, SelectField } from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, BusFront, Clock3, Sparkles, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { canOpen, useDemoAuth } from '@/features/access'

import { useResources, useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import { assignmentAvailability } from '../domain/assignment-availability'
import { queryTraffic, trafficOrders, type TrafficSearch } from '../domain/list-query'
import { shortDate, stageLabels, suggestAssignment, type Service } from '../domain/operations'
import {
  agendaStripDates,
  calendarToday,
  labeledDay,
  shortWeekday,
} from '../domain/traffic-calendar'
import { AssignmentAvailabilityAlert } from './assignment-availability-alert'
import { ListPagination, nextOrder, SortControl, SortField } from './operation-list-controls'
import { EmptyBlock, RouteLabel, StatusBadge, WorkspacePage } from './operation-primitives'
import { TrafficCalendarNavigation, TrafficPeriodView } from './traffic-calendar-view'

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
  const availability = assignmentAvailability(service, services, vehicleId, driverId, resources)
  const conflict = Boolean(availability.capacity || availability.clashes.length)
  const blocked = !availability.vehicle || !availability.driver || conflict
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
            {conflict ? <AssignmentAvailabilityAlert availability={availability} /> : null}
            {!conflict && error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                isPending={pending}
                pendingLabel="Guardando…"
                isDisabled={blocked || (!changed && assigned)}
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
                isDisabled={!canPublish || blocked}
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
const trafficColumns = 'lg:grid-cols-[5.75rem_minmax(0,1.25fr)_minmax(0,1fr)_5rem_6rem_1rem]'

export function TrafficPage({
  search,
  onSearch,
}: {
  search: TrafficSearch
  onSearch: (next: TrafficSearch) => void
}) {
  const { workspace } = useWorkspace()
  const result = queryTraffic(workspace, search)
  const { booked, selection, picked, focus, view, periodRows, rows, total } = result
  const agenda = view === 'agenda'
  const today = calendarToday()
  const strip = agendaStripDates(selection)
  /** Si hoy no entra en la tira, se fija una casilla «Hoy» en el lado hacia el que queda. */
  const todaySide = strip.includes(today) ? null : today < selection ? 'before' : 'after'
  const todayCount = booked.filter((row) => row.trip.date === today).length
  const todayPin = (
    <Link
      to="/trafico"
      search={{ ...search, fecha: today, ref: undefined, pagina: undefined }}
      aria-label={
        'Volver a hoy, ' +
        labeledDay(today) +
        (todayCount ? ', ' + todayCount + (todayCount === 1 ? ' servicio' : ' servicios') : '')
      }
      className="border-border bg-background text-primary hover:bg-muted flex min-h-14 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border text-xs font-semibold transition-colors sm:w-16"
    >
      <span className="flex items-center gap-0.5 text-xs font-medium">
        {todaySide === 'before' ? <ArrowLeft size={12} aria-hidden="true" /> : null}
        Hoy
        {todaySide === 'after' ? <ArrowRight size={12} aria-hidden="true" /> : null}
      </span>
      <span className="border-primary border-b-2 text-sm font-bold tabular-nums">
        {Number(today.slice(-2))}
      </span>
      <span
        aria-hidden="true"
        className={'size-1.5 rounded-full ' + (todayCount ? 'bg-primary' : 'bg-transparent')}
      />
    </Link>
  )
  const serviceCount = new Map<string, number>()
  for (const day of booked.map((row) => row.trip.date))
    serviceCount.set(day, (serviceCount.get(day) ?? 0) + 1)
  const orderState = { ...search, orden: search.orden ?? 'salida' } as const
  const driverOptions = [
    { id: '', label: 'Todos' },
    { id: 'none', label: 'Sin asignar' },
    ...workspace.resources.drivers.map((row) => ({ id: row.id, label: row.name })),
  ]
  function pickDate(date: string) {
    onSearch({ fecha: date, ref: undefined, pagina: undefined })
  }
  function applyOrder(key: TrafficSearch['orden']) {
    if (key) onSearch(nextOrder(orderState, key))
  }
  function serviceLink(row: Service, className: string, content: ReactNode) {
    return (
      <Link
        to="/trafico"
        search={{ ...search, ref: row.reference, fecha: picked ? selection : search.fecha }}
        aria-label={
          'Abrir ' + row.customer + ', ' + row.trip.departure + ', ' + stageLabels[row.stage]
        }
        className={className}
      >
        {content}
      </Link>
    )
  }
  return (
    <WorkspacePage title="Tráfico">
      <TrafficCalendarNavigation
        view={view}
        date={selection}
        onDate={pickDate}
        onView={(vista) => onSearch({ vista, fecha: selection, ref: undefined, pagina: undefined })}
      />
      {agenda ? (
        <nav className="flex max-w-full min-w-0 gap-1 sm:gap-2" aria-label="Fecha de planificación">
          {todaySide === 'before' ? todayPin : null}
          <div className="grid min-w-0 flex-1 grid-cols-7 gap-1">
            {strip.map((day) => {
              const count = serviceCount.get(day) ?? 0
              const selected = day === selection
              const isToday = day === today
              return (
                <Link
                  key={day}
                  to="/trafico"
                  search={{ ...search, fecha: day, ref: undefined, pagina: undefined }}
                  aria-current={selected ? 'date' : undefined}
                  aria-label={
                    (isToday ? 'Hoy, ' : '') +
                    labeledDay(day) +
                    (count ? ', ' + count + (count === 1 ? ' servicio' : ' servicios') : '')
                  }
                  className={
                    'flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md border text-xs font-semibold transition-colors ' +
                    (selected
                      ? 'border-primary bg-accent text-accent-foreground'
                      : 'bg-background text-muted-foreground hover:bg-muted border-transparent')
                  }
                >
                  <span
                    className={'text-xs uppercase ' + (isToday ? 'text-primary' : 'font-medium')}
                  >
                    {shortWeekday(day)}
                  </span>
                  <span
                    className={
                      'text-sm tabular-nums ' +
                      (isToday ? 'text-primary border-primary border-b-2 font-bold' : '')
                    }
                  >
                    {Number(day.slice(-2))}
                  </span>
                  <span
                    aria-hidden="true"
                    className={'size-1.5 rounded-full ' + (count ? 'bg-primary' : 'bg-transparent')}
                  />
                </Link>
              )
            })}
          </div>
          {todaySide === 'after' ? todayPin : null}
        </nav>
      ) : null}
      {/* Móvil: buscador arriba y los filtros de dos en dos; desde sm, en una sola fila. */}
      <div className="no-print grid min-w-0 grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
        <SelectField
          label="Estado"
          aria-label="Filtrar tráfico por estado"
          className="min-w-0 sm:w-44"
          items={
            [
              { id: 'all', label: 'Todos' },
              { id: 'pending', label: 'Pendiente de asignar' },
              { id: 'assigned', label: 'Asignado' },
              { id: 'published', label: 'Publicado' },
            ] as const
          }
          getItemKey={(item) => item.id}
          getItemLabel={(item) => item.label}
          value={search.estado ?? 'all'}
          onChange={(value) =>
            onSearch({
              estado:
                value === 'pending' || value === 'assigned' || value === 'published'
                  ? value
                  : 'all',
              ref: undefined,
              pagina: undefined,
            })
          }
        />
        <SelectField
          label="Conductor"
          className="min-w-0 sm:w-44"
          items={driverOptions}
          getItemKey={(item) => item.id}
          getItemLabel={(item) => item.label}
          value={search.conductor ?? ''}
          onChange={(value) =>
            onSearch({
              conductor: typeof value === 'string' ? value || undefined : undefined,
              ref: undefined,
              pagina: undefined,
            })
          }
        />
        <SearchField
          aria-label="Buscar servicios de tráfico"
          placeholder="Cliente, trayecto o vehículo"
          className="order-first col-span-2 w-full min-w-0 sm:order-none sm:w-56"
          value={search.q ?? ''}
          onChange={(q) => onSearch({ q: q || undefined, ref: undefined, pagina: undefined })}
        />
        {agenda ? (
          <SortField
            state={orderState}
            options={trafficOrders}
            defaultLabel="Hora de salida"
            onChange={onSearch}
            className="col-span-2 min-w-0 sm:w-44 lg:hidden"
          />
        ) : null}
      </div>
      {agenda ? (
        <Card
          variant="flat"
          className="border-border bg-background min-w-0 gap-0 rounded-lg border py-0"
        >
          <CardContent className="p-0">
            <h2 className="border-border text-muted-foreground border-b px-3 py-2.5 text-xs font-semibold">
              {total} {total === 1 ? 'servicio' : 'servicios'}
            </h2>
            <div
              className={
                'border-border bg-muted/40 text-muted-foreground hidden items-center gap-2 border-b px-3 py-0.5 text-[11px] font-semibold lg:grid ' +
                trafficColumns
              }
              aria-label="Ordenar servicios del día"
            >
              <SortControl id="salida" state={orderState} label="Salida" onOrder={applyOrder} />
              <SortControl id="cliente" state={orderState} label="Cliente" onOrder={applyOrder} />
              <span className="px-1">Trayecto</span>
              <SortControl id="viajeros" state={orderState} label="Viajeros" onOrder={applyOrder} />
              <SortControl id="estado" state={orderState} label="Estado" onOrder={applyOrder} />
              <span />
            </div>
            {rows.length ? (
              <ul className="divide-border divide-y" aria-label="Servicios del día">
                {rows.map((row) => (
                  <li key={row.reference}>
                    {serviceLink(
                      row,
                      'list-link hover:bg-muted/50 grid min-h-11 w-full grid-cols-[3.55rem_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 text-left ' +
                        trafficColumns,
                      <>
                        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                          <Clock3 size={14} aria-hidden="true" className="hidden sm:inline" />
                          {row.trip.departure}
                        </span>
                        <span className="grid min-w-0 gap-0.5">
                          <span className="truncate text-sm font-semibold">{row.customer}</span>
                          <span className="text-muted-foreground truncate text-xs">
                            {row.reference}
                            <span className="lg:hidden"> · {row.trip.passengers} viajeros</span>
                          </span>
                        </span>
                        <span className="text-muted-foreground hidden min-w-0 truncate text-xs lg:block">
                          <RouteLabel trip={row.trip} />
                        </span>
                        <span className="text-muted-foreground hidden text-xs tabular-nums lg:block">
                          {row.trip.passengers}
                        </span>
                        <span>
                          <StatusBadge stage={row.stage} />
                        </span>
                        <ArrowRight
                          size={14}
                          aria-hidden="true"
                          className="text-muted-foreground hidden lg:block"
                        />
                      </>,
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                <p className="text-muted-foreground text-sm">
                  No hay servicios en este día con esos filtros.
                </p>
                {search.q || search.conductor || (search.estado && search.estado !== 'all') ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={() =>
                      onSearch({
                        q: undefined,
                        estado: 'all',
                        conductor: undefined,
                        pagina: undefined,
                      })
                    }
                  >
                    Limpiar filtros
                  </Button>
                ) : null}
              </div>
            )}
            <ListPagination {...result} onPage={(pagina) => onSearch({ pagina })} />
          </CardContent>
        </Card>
      ) : (
        <TrafficPeriodView
          rows={periodRows}
          date={selection}
          picked={picked}
          view={view}
          onDate={pickDate}
          event={serviceLink}
        />
      )}
      <Dialog
        open={!!focus}
        onOpenChange={(open) => {
          if (!open) onSearch({ ref: undefined })
        }}
        title={focus ? focus.customer + ' · ' + focus.reference : 'Servicio'}
        description={
          focus
            ? shortDate(focus.trip.date) +
              ' · ' +
              focus.trip.departure +
              ' · ' +
              focus.trip.origin +
              ' → ' +
              focus.trip.destination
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

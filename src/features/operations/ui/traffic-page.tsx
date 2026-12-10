import { Button, Card, CardContent, SelectField } from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowRight, BusFront, CalendarDays, Clock3, Sparkles, Users } from 'lucide-react'
import { useState } from 'react'

import { canOpen, useDemoAuth } from '@/features/access'

import { useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import {
  assignmentIssue,
  crew,
  isBooked,
  shortDate,
  suggestAssignment,
  vehicleFleet,
  type Service,
} from '../domain/operations'
import { EmptyBlock, RouteLabel, StatusBadge, WorkspacePage } from './operation-primitives'

function ResourceCard({ service, services }: { service: Service; services: Service[] }) {
  const [vehicleId, setVehicle] = useState(service.vehicleId ?? '')
  const [driverId, setDriver] = useState(service.driverId ?? '')
  const [notice, setNotice] = useState('')
  const { run, error } = useServiceAction(service.reference)
  const { account } = useDemoAuth()
  const published = service.stage === 'published'
  const assigned = service.stage === 'assigned'
  const changed = vehicleId !== service.vehicleId || driverId !== service.driverId
  const canPublish = assigned && !changed
  const vehicle = vehicleFleet.find((item) => item.id === service.vehicleId)
  const driver = crew.find((item) => item.id === service.driverId)
  const conflict =
    vehicleId && driverId ? assignmentIssue(service, services, vehicleId, driverId) : null
  function suggest() {
    const pair = suggestAssignment(service, services)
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
                items={vehicleFleet}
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
                items={crew}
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
                isDisabled={!vehicleId || !driverId || !!conflict || (!changed && assigned)}
                onPress={() => {
                  if (run({ kind: 'assign', vehicleId, driverId }))
                    setNotice('Asignación guardada. Aún no está publicada.')
                }}
              >
                Guardar asignación
              </Button>
              <Button
                size="sm"
                variant={canPublish ? 'default' : 'outline'}
                isDisabled={!canPublish || !!conflict}
                onPress={() => run({ kind: 'publish' })}
              >
                Publicar al conductor
              </Button>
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
            <div className="border-border flex flex-wrap gap-3 border-t pt-3">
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
export function TrafficPage({ refId, date }: { refId?: string; date?: string }) {
  const { workspace } = useWorkspace()
  const booked = workspace.services
    .filter(isBooked)
    .sort((a, b) => (a.trip.date + a.trip.departure).localeCompare(b.trip.date + b.trip.departure))
  const dates = [...new Set(booked.map((s) => s.trip.date))]
  const focus = booked.find((s) => s.reference === refId)
  const selection = date ?? focus?.trip.date ?? dates[0]
  const visible = booked.filter((s) => s.trip.date === selection)
  const selected = visible.find((s) => s.reference === refId) ?? visible[0]
  return (
    <WorkspacePage title="Tráfico">
      <nav className="flex flex-wrap items-center gap-2" aria-label="Fecha de planificación">
        <CalendarDays size={17} aria-hidden="true" className="text-muted-foreground" />
        {dates.map((day) => (
          <Link
            key={day}
            to="/trafico"
            search={{ fecha: day }}
            className={
              'min-h-8 rounded-md px-2.5 py-1.5 text-xs font-semibold ' +
              (day === selection
                ? 'bg-accent text-accent-foreground'
                : 'bg-background text-muted-foreground hover:bg-muted')
            }
          >
            {shortDate(day)}
          </Link>
        ))}
      </nav>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(240px,1fr)_minmax(0,1.45fr)]">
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
                      search={{ ref: row.reference, fecha: selection }}
                      data-selected={row === selected}
                      aria-current={row === selected ? 'true' : undefined}
                      className="list-link hover:bg-muted/50 grid grid-cols-[48px_minmax(0,1fr)] gap-2 px-4 py-3"
                    >
                      <span className="text-muted-foreground mt-0.5 flex flex-col gap-1 text-xs font-semibold tabular-nums">
                        <Clock3 size={15} aria-hidden="true" />
                        {row.trip.departure}
                      </span>
                      <span className="grid min-w-0 gap-1">
                        <span className="min-w-0 truncate text-sm font-semibold">
                          {row.customer}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          <RouteLabel trip={row.trip} />
                        </span>
                        <span>
                          <StatusBadge stage={row.stage} />
                        </span>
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
        {selected ? (
          <ResourceCard
            key={selected.reference + selected.stage}
            service={selected}
            services={booked}
          />
        ) : (
          <EmptyBlock title="Confirma una reserva para planificarla" />
        )}
      </div>
    </WorkspacePage>
  )
}

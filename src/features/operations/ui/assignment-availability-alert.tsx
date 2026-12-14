import { BusFront, TriangleAlert, UserRound } from 'lucide-react'

import type { AssignmentAvailability, AssignmentClash } from '../domain/assignment-availability'
import { shortDate } from '../domain/operations'

function Slot({ date, window }: { date: string; window: NonNullable<AssignmentClash['overlap']> }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      <time dateTime={date + 'T' + window.departure}>{window.departure}</time>
      {'–'}
      <time dateTime={date + 'T' + window.arrival}>{window.arrival}</time>
    </span>
  )
}

export function AssignmentAvailabilityAlert({
  availability,
}: {
  availability: AssignmentAvailability
}) {
  const { capacity, clashes } = availability
  if (!capacity && !clashes.length) return null

  return (
    <div
      role="alert"
      className="border-warning/30 bg-warning/10 grid min-w-0 gap-2 rounded-lg border px-3 py-2.5 text-sm"
    >
      <div className="flex items-start gap-2">
        <TriangleAlert aria-hidden="true" size={17} className="text-warning mt-0.5 shrink-0" />
        <p className="font-semibold">
          {capacity && clashes.length
            ? 'Capacidad y horario'
            : capacity
              ? 'Plazas insuficientes'
              : 'Recursos ocupados'}
        </p>
      </div>
      {capacity ? (
        <p className="min-w-0 break-words">
          <strong>{capacity.vehicle.name}</strong> · {capacity.vehicle.seats} plazas para{' '}
          {capacity.passengers} viajeros.{' '}
          {capacity.missing === 1 ? 'Falta 1 plaza.' : `Faltan ${capacity.missing} plazas.`}
        </p>
      ) : null}
      {clashes.length ? (
        <ul className="divide-warning/25 divide-y">
          {clashes.map((clash) => (
            <li key={clash.reference} className="grid min-w-0 gap-1.5 py-2 first:pt-0 last:pb-0">
              <p className="min-w-0 break-words">
                <strong>{clash.reference}</strong>
                {clash.customer ? ' · ' + clash.customer : ''}
              </p>
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {clash.vehicle ? (
                  <span className="inline-flex items-center gap-1">
                    <BusFront aria-hidden="true" size={14} />
                    Vehículo: {clash.vehicle.name}
                  </span>
                ) : null}
                {clash.driver ? (
                  <span className="inline-flex items-center gap-1">
                    <UserRound aria-hidden="true" size={14} />
                    Conductor: {clash.driver.name}
                  </span>
                ) : null}
              </p>
              <dl className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <div className="inline-flex flex-wrap gap-x-1">
                  <dt>Horario del servicio:</dt>
                  <dd>
                    {shortDate(clash.date)}
                    {clash.reserved ? (
                      <>
                        {' '}
                        · <Slot date={clash.date} window={clash.reserved} />
                      </>
                    ) : (
                      ' · Sin horas completas'
                    )}
                  </dd>
                </div>
                {clash.overlap ? (
                  <div className="text-foreground inline-flex flex-wrap gap-x-1 font-medium">
                    <dt>Coinciden:</dt>
                    <dd>
                      <Slot date={clash.date} window={clash.overlap} />
                    </dd>
                  </div>
                ) : null}
              </dl>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-muted-foreground text-xs">
        {capacity && !clashes.length
          ? 'Elige un vehículo con más plazas o pide una sugerencia.'
          : 'Cambia los recursos ocupados o usa Sugerir asignación.'}
      </p>
    </div>
  )
}

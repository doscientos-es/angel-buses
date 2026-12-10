import { requestConfirmation, resolveConfirmation } from '../domain/confirmation'
import {
  assertTrip,
  assignmentIssue,
  estimate,
  formatMoment,
  invoiceOptions,
  isBooked,
  suggestedDeposit,
  type InvoiceKind,
  type Service,
  type Trip,
} from '../domain/operations'

export type ServiceAction =
  | { kind: 'quote'; trip: Trip; cents: number }
  | { kind: 'send' | 'accept' | 'deny' | 'publish' }
  | { kind: 'payment'; cents: number }
  | { kind: 'assign'; vehicleId: string; driverId: string }
  | { kind: 'invoice'; invoiceKind: InvoiceKind }
  | { kind: 'expense'; description: string; cents: number; photo?: string }

const stamp = (s: Service, patch: Partial<Service>, title: string, now: number): Service => ({
  ...s,
  ...patch,
  events: [{ title, date: formatMoment(now) }, ...s.events],
})

function assertPendingQuote(s: Service) {
  if (s.stage === 'denied') throw new Error('Esta solicitud ya fue denegada.')
  if (s.stage !== 'quoted') throw new Error('Primero simula el envío del presupuesto.')
  if (s.confirmation && s.confirmation.status !== 'pending')
    throw new Error('Esta confirmación ya está resuelta y no se puede modificar.')
}

export function applyServiceAction(
  s: Service,
  action: ServiceAction,
  all: Service[],
  now = Date.now(),
): Service {
  const update = (target: Service, patch: Partial<Service>, title: string) =>
    stamp(target, patch, title, now)
  switch (action.kind) {
    case 'quote': {
      if (s.stage === 'published' || s.invoices.length)
        throw new Error('Este servicio ya se ha publicado o facturado.')
      if (s.stage === 'denied') throw new Error('Esta solicitud ya fue denegada.')
      assertTrip(action.trip)
      if (!Number.isSafeInteger(action.cents) || action.cents < 1)
        throw new Error('Introduce un precio válido.')
      if (Math.max(s.payments, s.advanceCents ?? 0) > action.cents)
        throw new Error('El nuevo total no puede ser inferior a los pagos registrados.')
      if (isBooked(s))
        return update(
          s,
          {
            trip: action.trip,
            quoteCents: action.cents,
            stage: 'booked',
            advanceCents: s.advanceCents ?? suggestedDeposit(s.quoteCents ?? 0),
            vehicleId: undefined,
            driverId: undefined,
          },
          'Servicio revisado; pendiente de reasignación',
        )
      return update(
        s,
        { trip: action.trip, quoteCents: action.cents, stage: 'draft', confirmation: undefined },
        'Presupuesto revisado y guardado',
      )
    }
    case 'send':
      if (s.stage !== 'draft') throw new Error('Guarda primero el presupuesto.')
      return update(
        s,
        { stage: 'quoted', confirmation: requestConfirmation(now) },
        'Envío registrado; avisos a las 24 h y 48 h, denegación a los 7 días',
      )
    case 'accept':
      assertPendingQuote(s)
      return update(
        s,
        {
          stage: 'booked',
          advanceCents: s.advanceCents ?? suggestedDeposit(s.quoteCents ?? 0),
          confirmation: s.confirmation && resolveConfirmation(s.confirmation, 'confirmed', now),
        },
        'Reserva confirmada; avisos pendientes cancelados',
      )
    case 'deny':
      assertPendingQuote(s)
      return update(
        s,
        {
          stage: 'denied',
          confirmation: s.confirmation && resolveConfirmation(s.confirmation, 'denied', now),
        },
        'Solicitud denegada; avisos pendientes cancelados',
      )
    case 'payment':
      if (
        !isBooked(s) ||
        !Number.isSafeInteger(action.cents) ||
        action.cents <= 0 ||
        action.cents > (s.quoteCents ?? 0) - s.payments
      )
        throw new Error('El pago debe estar entre cero y el saldo pendiente.')
      return update(s, { payments: s.payments + action.cents }, 'Pago externo registrado')
    case 'assign': {
      if (!isBooked(s) || s.stage === 'published')
        throw new Error('Este servicio no admite cambios de asignación.')
      const error = assignmentIssue(s, all, action.vehicleId, action.driverId)
      if (error) throw new Error(error)
      return update(
        s,
        { stage: 'assigned', vehicleId: action.vehicleId, driverId: action.driverId },
        'Tráfico guardó vehículo y conductor',
      )
    }
    case 'publish': {
      if (s.stage !== 'assigned' || !s.vehicleId || !s.driverId)
        throw new Error('Asigna un vehículo y un conductor antes de publicar.')
      const error = assignmentIssue(s, all, s.vehicleId, s.driverId)
      if (error) throw new Error(error)
      return update(
        s,
        { stage: 'published' },
        'Tráfico publicó el servicio en el portal de conductor',
      )
    }
    case 'invoice': {
      if (s.stage !== 'published') throw new Error('Publica primero el servicio desde Tráfico.')
      const next = invoiceOptions(s).find((row) => row.kind === action.invoiceKind)
      if (!next || next.cents <= 0) throw new Error('Este documento ya no se puede generar.')
      const id = s.reference + '-F' + (s.invoices.length + 1)
      return update(
        s,
        { invoices: [...s.invoices, { id, kind: next.kind, cents: next.cents }] },
        'Documento de facturación preparado',
      )
    }
    case 'expense': {
      if (s.stage !== 'published') throw new Error('Solo puedes registrar gastos en un servicio publicado.')
      if (!action.description.trim() && !action.photo) throw new Error('Añade un concepto o una foto del justificante.')
      if (!Number.isInteger(action.cents) || action.cents < 0) throw new Error('Indica un importe válido.')
      const expense = { id: `${s.reference}-G${(s.expenses?.length ?? 0) + 1}`, description: action.description.trim() || 'Gasto con justificante adjunto', cents: action.cents, ...(action.photo ? { photo: action.photo } : {}), createdAt: formatMoment(now) }
      return update(s, { expenses: [...(s.expenses ?? []), expense] }, 'Conductor registró un gasto')
    }
  }
}

export function defaultQuote(trip: Trip) {
  return trip.kilometers > 0 && trip.passengers > 0 ? estimate(trip) : 0
}

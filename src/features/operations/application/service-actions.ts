import { requestConfirmation, resolveConfirmation } from '../domain/confirmation'
import { paymentMethodOption, type PaymentMethod } from '../domain/external-payment'
import {
  assertTrip,
  assignmentIssue,
  defaultResources,
  estimate,
  formatMoment,
  invoiceOptions,
  isBooked,
  money,
  suggestedDeposit,
  type Channel,
  type InvoiceKind,
  type Resources,
  type Service,
  type Trip,
} from '../domain/operations'
import { hasSameQuote } from '../domain/quote'
import { tripTariff, type QuotePricing, type QuotePricingKind } from '../domain/quote-pricing'

export type ServiceAction =
  | { kind: 'quote'; trip: Trip; cents: number; pricingKind?: QuotePricingKind }
  | { kind: 'send' | 'accept' | 'deny' | 'publish' | 'unassign' }
  | { kind: 'edit'; customer: string; channel: Channel; message: string }
  | { kind: 'payment'; cents: number; method: PaymentMethod; expectedPayments: number }
  | { kind: 'assign'; vehicleId: string; driverId: string }
  | { kind: 'invoice'; invoiceKind: InvoiceKind }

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
  resources: Resources = defaultResources,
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
      const sameQuote = hasSameQuote(s, action.trip, action.cents)
      if (sameQuote && (!action.pricingKind || action.pricingKind === s.quotePricing?.kind))
        return s
      const quotePricing: QuotePricing =
        action.pricingKind === 'tariff' ? tripTariff(action.trip) : { kind: 'manual' }
      if (quotePricing.kind === 'tariff' && quotePricing.totalCents !== action.cents)
        throw new Error('El total no coincide con la tarifa. Vuelve a aplicar la referencia.')
      if (sameQuote) return update(s, { quotePricing }, 'Desglose del presupuesto actualizado')
      const trip = {
        ...action.trip,
        origin: action.trip.origin.trim(),
        destination: action.trip.destination.trim(),
      }
      if (isBooked(s))
        return update(
          s,
          {
            trip,
            quoteCents: action.cents,
            quotePricing,
            stage: 'booked',
            advanceCents: s.advanceCents ?? suggestedDeposit(s.quoteCents ?? 0),
            vehicleId: undefined,
            driverId: undefined,
          },
          'Servicio revisado; pendiente de reasignación',
        )
      return update(
        s,
        { trip, quoteCents: action.cents, quotePricing, stage: 'draft', confirmation: undefined },
        'Presupuesto revisado y guardado',
      )
    }
    case 'send':
      if (s.stage === 'quoted' && s.confirmation?.status === 'pending') return s
      if (s.stage !== 'draft') throw new Error('Guarda primero el presupuesto.')
      return update(
        s,
        { stage: 'quoted', confirmation: requestConfirmation(now) },
        'Envío registrado; avisos a las 24 h y 48 h, denegación a los 7 días',
      )
    case 'accept':
      if (isBooked(s) && s.confirmation?.status === 'confirmed') return s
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
      if (s.stage === 'denied' && s.confirmation?.resolvedBy === 'manual') return s
      assertPendingQuote(s)
      return update(
        s,
        {
          stage: 'denied',
          confirmation: s.confirmation && resolveConfirmation(s.confirmation, 'denied', now),
        },
        'Solicitud denegada; avisos pendientes cancelados',
      )
    case 'payment': {
      const method = paymentMethodOption(action.method)
      if (!method) throw new Error('Selecciona un método de pago válido.')
      if (s.payments !== action.expectedPayments)
        throw new Error('El saldo ha cambiado. Cierra y vuelve a abrir el registro de pago.')
      if (
        !isBooked(s) ||
        !Number.isSafeInteger(action.cents) ||
        action.cents <= 0 ||
        action.cents > (s.quoteCents ?? 0) - s.payments
      )
        throw new Error('El pago debe estar entre cero y el saldo pendiente.')
      return update(
        s,
        {
          payments: s.payments + action.cents,
          paymentRecords: [
            ...(s.paymentRecords ?? []),
            { cents: action.cents, method: method.id, recordedAt: now },
          ],
        },
        'Pago externo registrado: ' + money(action.cents) + ' · ' + method.label,
      )
    }
    case 'assign': {
      if (!isBooked(s) || s.stage === 'published')
        throw new Error('Este servicio no admite cambios de asignación.')
      if (
        s.stage === 'assigned' &&
        s.vehicleId === action.vehicleId &&
        s.driverId === action.driverId
      )
        return s
      const error = assignmentIssue(s, all, action.vehicleId, action.driverId, resources)
      if (error) throw new Error(error)
      return update(
        s,
        { stage: 'assigned', vehicleId: action.vehicleId, driverId: action.driverId },
        'Tráfico guardó vehículo y conductor',
      )
    }
    case 'publish': {
      if (s.stage === 'published') return s
      if (s.stage !== 'assigned' || !s.vehicleId || !s.driverId)
        throw new Error('Asigna un vehículo y un conductor antes de publicar.')
      const error = assignmentIssue(s, all, s.vehicleId, s.driverId, resources)
      if (error) throw new Error(error)
      return update(
        s,
        { stage: 'published' },
        'Tráfico publicó el servicio en el portal de conductor',
      )
    }
    case 'unassign':
      if (s.stage !== 'assigned' && s.stage !== 'published')
        throw new Error('Este servicio no tiene asignación que liberar.')
      if (s.invoices.length) throw new Error('El servicio ya tiene facturas.')
      return update(
        s,
        { stage: 'booked', vehicleId: undefined, driverId: undefined },
        'Tráfico liberó la asignación; pendiente de reasignar',
      )
    case 'edit': {
      if (s.invoices.length) throw new Error('El servicio ya tiene facturas.')
      const customer = action.customer.trim()
      const message = action.message.trim()
      if (!customer || !message) throw new Error('Indica el cliente y el mensaje.')
      if (s.customer === customer && s.channel === action.channel && s.message === message) return s
      return update(
        s,
        { customer, channel: action.channel, message },
        'Datos de la solicitud editados',
      )
    }
    case 'invoice': {
      if (s.stage !== 'published') throw new Error('Publica primero el servicio desde Tráfico.')
      const next = invoiceOptions(s).find((row) => row.kind === action.invoiceKind)
      if (!next || next.cents <= 0) throw new Error('Este documento ya no se puede generar.')
      const id = s.reference + '-F' + (s.invoices.length + 1)
      return update(
        s,
        { invoices: [...s.invoices, { id, kind: next.kind, cents: next.cents, issuedAt: now }] },
        'Documento de facturación preparado',
      )
    }
  }
}

export function defaultQuote(trip: Trip) {
  return trip.kilometers > 0 && trip.passengers > 0 ? estimate(trip) : 0
}

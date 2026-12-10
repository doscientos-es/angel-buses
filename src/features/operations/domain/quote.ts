import type { Service, Trip } from './operations'

/** Equality of saved quote inputs, not of its workflow state or history. */
export function hasSameQuote(service: Service, trip: Trip, cents: number) {
  const saved = service.trip
  return (
    service.quoteCents === cents &&
    saved.origin.trim() === trip.origin.trim() &&
    saved.destination.trim() === trip.destination.trim() &&
    saved.date === trip.date &&
    saved.departure === trip.departure &&
    saved.arrival === trip.arrival &&
    saved.passengers === trip.passengers &&
    saved.kilometers === trip.kilometers
  )
}

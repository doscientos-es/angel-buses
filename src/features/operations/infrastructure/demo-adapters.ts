import { fallbackTrip, type Trip } from '../domain/operations'

export interface IntakeAssistant {
  extract(message: string): Trip
}
const distances = new Map([
  ['mataró|girona', 144],
  ['mataró|vic', 118],
])
function place(raw: string, options: string[]) {
  return (
    options.find((name) => raw.toLocaleLowerCase('es').includes(name.toLocaleLowerCase('es'))) ?? ''
  )
}
export const localAssistant: IntakeAssistant = {
  extract(message) {
    const day = message.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/u)
    const iso = message.match(/\b\d{4}-\d{2}-\d{2}\b/u)
    const hours = [...message.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/gu)].map(
      (t) => t[1].padStart(2, '0') + ':' + t[2],
    )
    const origin = place(message, ['Mataró', 'Badalona', 'Granollers', 'Barcelona', 'Sabadell'])
    const destination = place(
      message,
      ['Girona', 'Vic', 'La Roca', 'Sant Celoni', 'Barcelona'].filter((n) => n !== origin),
    )
    return {
      ...fallbackTrip,
      date:
        iso?.[0] ??
        (day ? day[3] + '-' + day[2].padStart(2, '0') + '-' + day[1].padStart(2, '0') : ''),
      departure: hours[0] ?? '',
      arrival: hours[1] ?? '',
      origin,
      destination,
      passengers: Number(
        message.match(/\b(\d{1,3})\s*(?:personas|pasajeros|viajeros)\b/iu)?.[1] ??
          message.match(/somos\s+(\d{1,3})/iu)?.[1] ??
          0,
      ),
      kilometers: distances.get((origin + '|' + destination).toLowerCase()) ?? 0,
    }
  },
}

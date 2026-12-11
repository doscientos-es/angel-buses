import type { Service } from './operations'

export const trafficViews = [
  { id: 'agenda', label: 'Agenda' },
  { id: 'dia', label: 'Día' },
  { id: 'semana', label: 'Semana' },
  { id: 'mes', label: 'Mes' },
] as const
export type TrafficView = (typeof trafficViews)[number]['id']

const dayMs = 86_400_000
const iso = (value: Date) => value.toISOString().slice(0, 10)
const utc = (date: string) => new Date(date + 'T00:00:00Z')
const es = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' })
const headingDay = es({ day: 'numeric', weekday: 'long', month: 'long' })
const headingMonth = es({ month: 'long', year: 'numeric' })
const headingWeek = es({ day: 'numeric', month: 'short' })
const weekdayShort = es({ weekday: 'short' })
const weekdayLong = es({ weekday: 'long', day: 'numeric', month: 'long' })
const madrid = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', dateStyle: 'short' })

export function calendarToday() {
  return madrid.format(new Date())
}
const madridTime = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
/** Minutos transcurridos hoy (hora de Madrid), para la línea de «ahora». */
export function calendarNowMinutes() {
  return minuteOfDay(madridTime.format(new Date()))
}
export function parseCalendarDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^(?:19|20)\d{2}-\d{2}-\d{2}$/u.test(value)) return
  const date = utc(value)
  if (Number.isFinite(date.getTime()) && iso(date) === value) return value
}
/** `fecha` de la URL: un día (YYYY-MM-DD) o un mes sin día elegido (YYYY-MM). */
export function parseCalendarFecha(value: unknown): string | undefined {
  if (typeof value === 'string' && /^(?:19|20)\d{2}-(?:0[1-9]|1[0-2])$/u.test(value)) return value
  return parseCalendarDate(value)
}
export const isMonthOnly = (fecha?: string) => fecha?.length === 7
export function shiftCalendarDay(date: string, days: number) {
  return iso(new Date(utc(date).getTime() + days * dayMs))
}
function firstOfWeek(date: string) {
  return shiftCalendarDay(date, -((utc(date).getUTCDay() + 6) % 7))
}
/** Tira de días seguidos centrada en `date`: se desplaza con la selección para no perder la marca. */
export function agendaStripDates(date: string, size = 7) {
  const before = Math.floor(size / 2)
  return Array.from({ length: size }, (_, index) => shiftCalendarDay(date, index - before))
}
export function calendarDates(date: string, view: TrafficView) {
  if (view === 'agenda' || view === 'dia') return [date]
  const start = firstOfWeek(view === 'mes' ? date.slice(0, 7) + '-01' : date)
  return Array.from({ length: view === 'mes' ? 42 : 7 }, (_, index) =>
    shiftCalendarDay(start, index),
  )
}
/**
 * Periodo anterior/siguiente. En Semana se cae en hoy si está en la semana destino y, si no,
 * en su lunes. En Mes no se arrastra el día elegido del mes anterior:
 * se cae en hoy si pertenece al mes destino y, si no, en el mes sin día elegido (YYYY-MM).
 */
export function shiftCalendarPeriod(
  date: string,
  view: TrafficView,
  offset: -1 | 1,
  today = calendarToday(),
) {
  if (view === 'semana') {
    const target = shiftCalendarDay(date, 7 * offset)
    return firstOfWeek(target) === firstOfWeek(today) ? today : firstOfWeek(target)
  }
  if (view !== 'mes') return shiftCalendarDay(date, offset)
  const target = utc(date.slice(0, 7) + '-01')
  target.setUTCMonth(target.getUTCMonth() + offset)
  const month = iso(target).slice(0, 7)
  return today.slice(0, 7) === month ? today : month
}
export function periodLabel(date: string, view: TrafficView) {
  const format = view === 'mes' ? headingMonth : headingDay
  if (view !== 'semana') return format.format(utc(date))
  const start = firstOfWeek(date)
  return headingWeek.formatRange(utc(start), utc(shiftCalendarDay(start, 6)))
}
export const shortWeekday = (date: string) => weekdayShort.format(utc(date))
export const labeledDay = (date: string) => weekdayLong.format(utc(date))
export function minuteOfDay(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return (hour ?? 0) * 60 + (minute ?? 0)
}
export const displayHour = (minutes: number) =>
  String(Math.floor(minutes / 60)).padStart(2, '0') + ':00'

type TimelineCard = { service: Service; start: number; end: number; lane: number; lanes: number }
export function placeTrafficEvents(services: Service[]): TimelineCard[] {
  const placed: TimelineCard[] = []
  let cluster: TimelineCard[] = []
  let laneEnds: number[] = []
  function flush() {
    for (const card of cluster) placed.push({ ...card, lanes: laneEnds.length })
    cluster = []
    laneEnds = []
  }
  const ordered = [...services].sort(
    (a, b) =>
      a.trip.departure.localeCompare(b.trip.departure) || a.reference.localeCompare(b.reference),
  )
  for (const service of ordered) {
    const start = minuteOfDay(service.trip.departure)
    // Keep short blocks readable in a 48px / hour grid.
    const end = Math.max(start + 40, minuteOfDay(service.trip.arrival))
    if (laneEnds.length && laneEnds.every((laneEnd) => laneEnd <= start)) flush()
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start)
    if (lane < 0) lane = laneEnds.length
    laneEnds[lane] = end
    cluster.push({ service, start, end, lane, lanes: 1 })
  }
  flush()
  return placed
}

export function visibleTrafficHours(rows: Service[]) {
  const earliest = Math.min(8 * 60, ...rows.map((row) => minuteOfDay(row.trip.departure)))
  const latest = Math.max(
    19 * 60,
    ...rows.map((row) =>
      Math.max(minuteOfDay(row.trip.departure) + 40, minuteOfDay(row.trip.arrival)),
    ),
  )
  return { start: Math.floor(earliest / 60) * 60, end: Math.ceil(latest / 60) * 60 }
}

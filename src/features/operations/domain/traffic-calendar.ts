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
/** Días que se ven a la vez en cada vista (en Mes, solo los del mes mostrado). */
export function visibleCalendarDays(date: string, view: TrafficView) {
  if (view === 'agenda') return agendaStripDates(date)
  const days = calendarDates(date, view)
  return view === 'mes' ? days.filter((day) => day.slice(0, 7) === date.slice(0, 7)) : days
}
/** Dónde queda hoy respecto a lo visible: `null` si se ve, si no antes o después. */
export function todayDirection(date: string, view: TrafficView, today: string) {
  const days = visibleCalendarDays(date, view)
  if (days.includes(today)) return null
  return today < (days[0] ?? date) ? 'before' : 'after'
}
export const shortDayLabel = (date: string) => headingWeek.format(utc(date))
export function calendarDates(date: string, view: TrafficView) {
  if (view === 'agenda' || view === 'dia') return [date]
  const start = firstOfWeek(view === 'mes' ? date.slice(0, 7) + '-01' : date)
  return Array.from({ length: view === 'mes' ? 42 : 7 }, (_, index) =>
    shiftCalendarDay(start, index),
  )
}
export function shiftCalendarPeriod(date: string, view: TrafficView, offset: -1 | 1) {
  if (view !== 'mes') return shiftCalendarDay(date, view === 'semana' ? 7 * offset : offset)
  const target = utc(date.slice(0, 7) + '-01')
  target.setUTCMonth(target.getUTCMonth() + offset)
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(last, utc(date).getUTCDate()))
  return iso(target)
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

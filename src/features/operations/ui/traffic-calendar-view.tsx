import { Button, Card, CardContent, SegmentedControl, SegmentedControlItem } from '@doscientos/ui'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

import { stageLabels, type Service } from '../domain/operations'
import {
  calendarDates,
  calendarToday,
  displayHour,
  labeledDay,
  periodLabel,
  placeTrafficEvents,
  shiftCalendarPeriod,
  shortWeekday,
  trafficViews,
  visibleTrafficHours,
  type TrafficView,
} from '../domain/traffic-calendar'
import { RouteLabel } from './operation-primitives'

type TrafficEvent = (row: Service, className: string, content: ReactNode) => ReactNode
type CalendarProps = {
  onDate: (date: string) => void
  onView: (view: TrafficView) => void
  view: TrafficView
  date: string
}

export function TrafficCalendarNavigation({ view, date, onDate, onView }: CalendarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1">
        <Button size="sm" variant="outline" onPress={() => onDate(calendarToday())}>
          Hoy
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Periodo anterior"
          onPress={() => onDate(shiftCalendarPeriod(date, view, -1))}
          className="!size-10 !min-w-0 !p-0"
        >
          <ChevronLeft size={17} aria-hidden="true" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Periodo siguiente"
          onPress={() => onDate(shiftCalendarPeriod(date, view, 1))}
          className="!size-10 !min-w-0 !p-0"
        >
          <ChevronRight size={17} aria-hidden="true" />
        </Button>
        <h2 className="text-sm font-bold first-letter:uppercase sm:text-base" aria-live="polite">
          {periodLabel(date, view)}
        </h2>
      </div>
      <SegmentedControl
        aria-label="Vista de Tráfico"
        value={view}
        onChange={(value) => {
          const option = trafficViews.find((item) => item.id === value)
          if (option) onView(option.id)
        }}
        className="max-w-full"
      >
        {trafficViews.map(({ id, label }) => (
          <SegmentedControlItem key={id} value={id}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  )
}

function eventTone(stage: Service['stage']) {
  if (stage === 'published') return 'border-[var(--success)]/60 bg-[var(--success)]/10'
  if (stage === 'assigned') return 'border-primary/60 bg-primary/10'
  return 'border-[var(--warning)]/70 bg-[var(--warning)]/10'
}
function groupDays(rows: Service[]) {
  const groups = new Map<string, Service[]>()
  for (const row of rows) {
    const group = groups.get(row.trip.date)
    if (group) group.push(row)
    else groups.set(row.trip.date, [row])
  }
  return groups
}

export function TrafficPeriodView({
  rows,
  date,
  view,
  onDate,
  event,
}: {
  rows: Service[]
  date: string
  view: 'dia' | 'semana' | 'mes'
  onDate: (date: string) => void
  event: TrafficEvent
}) {
  const days = calendarDates(date, view)
  const groups = groupDays(rows)
  const today = calendarToday()
  return (
    <Card
      variant="flat"
      className="border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
    >
      <CardContent className="p-0">
        {view === 'mes' ? (
          <MonthGrid {...{ days, groups, date, today, onDate, event }} />
        ) : (
          <TimelineGrid {...{ days, groups, rows, date, today, event }} />
        )}
      </CardContent>
    </Card>
  )
}

function MonthGrid({
  days,
  groups,
  date,
  today,
  onDate,
  event,
}: {
  days: string[]
  groups: Map<string, Service[]>
  date: string
  today: string
  onDate: (date: string) => void
  event: TrafficEvent
}) {
  const weekdayNames = days.slice(0, 7).map(shortWeekday)
  const activeRows = groups.get(date) ?? []
  return (
    <>
      <div className="border-border bg-muted/40 text-muted-foreground grid grid-cols-7 border-b">
        {weekdayNames.map((day) => (
          <span
            key={day}
            className="truncate py-2 text-center text-xs font-semibold first-letter:uppercase"
          >
            {day}
          </span>
        ))}
      </div>
      <div className="bg-border grid grid-cols-7 gap-px">
        {days.map((day) => {
          const services = groups.get(day) ?? []
          const outside = day.slice(0, 7) !== date.slice(0, 7)
          return (
            <div
              key={day}
              className={
                'min-w-0 pb-1 md:min-h-24 ' +
                (outside ? 'bg-muted text-muted-foreground' : 'bg-background')
              }
            >
              <Button
                variant="ghost"
                size="sm"
                className="focus-visible:ring-ring flex !min-h-11 w-full !min-w-0 items-center !justify-center !gap-0 rounded !px-0.5 !text-xs font-semibold focus-visible:ring-2 md:!justify-start md:!px-2"
                onPress={() => onDate(day)}
                aria-pressed={day === date}
                aria-current={day === today ? 'date' : undefined}
                aria-label={
                  labeledDay(day) +
                  (services.length
                    ? ', ' + services.length + (services.length === 1 ? ' servicio' : ' servicios')
                    : '')
                }
              >
                <span
                  className={
                    'grid size-6 shrink-0 place-items-center rounded-full tabular-nums ' +
                    (day === date
                      ? 'bg-primary text-primary-foreground'
                      : day === today
                        ? 'bg-accent text-accent-foreground'
                        : '')
                  }
                >
                  {Number(day.slice(-2))}
                </span>
                {services.length ? (
                  <span className="text-primary md:hidden" aria-hidden="true">
                    {services.length}
                  </span>
                ) : null}
              </Button>
              <div className="hidden gap-1 px-1 md:grid">
                {services.slice(0, 2).map((service) => (
                  <div key={service.reference} className="min-w-0">
                    {event(
                      service,
                      'block truncate rounded border-l-2 px-1.5 py-1 text-[11px] font-semibold hover:opacity-80 ' +
                        eventTone(service.stage),
                      <>
                        {service.trip.departure} {service.customer}
                      </>,
                    )}
                  </div>
                ))}
                {services.length > 2 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onPress={() => onDate(day)}
                    className="text-muted-foreground !min-h-7 w-fit !justify-start !px-1 !text-xs hover:underline"
                  >
                    +{services.length - 2} más
                  </Button>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
      <div className="border-border border-t p-3">
        <h3 className="mb-1 text-xs font-semibold first-letter:uppercase">{labeledDay(date)}</h3>
        {activeRows.length ? (
          <ul className="divide-border divide-y">
            {activeRows.map((service) => (
              <li key={service.reference} className="min-w-0">
                {event(
                  service,
                  'hover:bg-muted/70 flex min-h-10 items-center gap-3 rounded px-1 text-xs',
                  <>
                    <span className="text-muted-foreground tabular-nums">
                      {service.trip.departure}
                    </span>
                    <span className="min-w-0 truncate font-semibold">{service.customer}</span>
                    <span className="text-muted-foreground ml-auto shrink-0 text-[11px]">
                      {stageLabels[service.stage]}
                    </span>
                  </>,
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-xs">No hay servicios para este día.</p>
        )}
      </div>
    </>
  )
}

const hourHeight = 48
function TimelineGrid({
  days,
  groups,
  rows,
  date,
  today,
  event,
}: {
  days: string[]
  groups: Map<string, Service[]>
  rows: Service[]
  date: string
  today: string
  event: TrafficEvent
}) {
  const { start, end } = visibleTrafficHours(rows)
  const hours = Array.from({ length: (end - start) / 60 }, (_, index) => start + index * 60)
  const offset = (minute: number) => ((minute - start) / 60) * hourHeight
  const grid = 'grid-cols-[3.3rem_minmax(0,1fr)]'
  const columns = days.length === 1 ? 'grid-cols-1' : 'min-w-[39rem] grid-cols-7'
  return (
    <>
      <div
        className="overflow-x-auto overscroll-x-contain"
        role="region"
        aria-label="Calendario por horas"
      >
        <div className="min-w-max">
          <div className={'border-border bg-muted/40 grid border-b ' + grid}>
            <span className="text-muted-foreground py-2 text-center text-[10px]">Hora</span>
            <div className={'divide-border grid divide-x ' + columns}>
              {days.map((day) => (
                <div
                  key={day}
                  aria-label={labeledDay(day)}
                  aria-current={day === today ? 'date' : undefined}
                  className={
                    'px-1.5 py-2 text-center text-xs font-semibold first-letter:uppercase ' +
                    (day === date ? 'text-primary' : 'text-muted-foreground')
                  }
                >
                  {shortWeekday(day)} {Number(day.slice(-2))}
                </div>
              ))}
            </div>
          </div>
          <div className={'grid ' + grid}>
            <div className="text-muted-foreground border-border bg-background sticky left-0 z-10 border-r">
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="border-border border-b px-1 pt-1 text-center text-[10px] tabular-nums"
                  style={{ height: hourHeight }}
                >
                  {displayHour(hour)}
                </div>
              ))}
            </div>
            <div className={'divide-border grid divide-x ' + columns}>
              {days.map((day) => (
                <div
                  key={day}
                  className={'relative min-w-0 ' + (day === date ? 'bg-primary/3' : '')}
                  aria-label={labeledDay(day)}
                >
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="border-border/70 border-b"
                      aria-hidden="true"
                      style={{ height: hourHeight }}
                    />
                  ))}
                  {placeTrafficEvents(groups.get(day) ?? []).map(
                    ({ service, start, end, lane, lanes }) => (
                      <div
                        key={service.reference}
                        className="absolute min-w-0 px-0.5 pt-0.5"
                        style={{
                          top: offset(start),
                          height: offset(end) - offset(start),
                          left: (lane * 100) / lanes + '%',
                          width: 100 / lanes + '%',
                        }}
                      >
                        {event(
                          service,
                          'focus-visible:ring-ring block h-full min-w-0 overflow-hidden rounded border-l-2 px-1.5 py-0.5 text-[11px] leading-4 hover:opacity-80 focus-visible:ring-2 ' +
                            eventTone(service.stage),
                          <>
                            <span className="block truncate tabular-nums">
                              {service.trip.departure}–{service.trip.arrival}
                            </span>
                            <span className="block truncate font-bold">{service.customer}</span>
                            {days.length === 1 && end - start >= 75 ? (
                              <span className="text-muted-foreground block truncate">
                                <RouteLabel trip={service.trip} />
                              </span>
                            ) : null}
                          </>,
                        )}
                      </div>
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {!rows.length ? (
        <p className="border-border text-muted-foreground border-t p-3 text-xs">
          No hay servicios en este periodo con los filtros actuales.
        </p>
      ) : null}
    </>
  )
}

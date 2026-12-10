import { Badge, Button } from '@doscientos/ui'
import { Ban, Check, Clock3, FlaskConical, MailCheck, X } from 'lucide-react'

import {
  DAY,
  confirmationHistory,
  stepPlan,
  statusLabels,
  type Confirmation,
  type StepState,
} from '../domain/confirmation'
import { formatMoment } from '../domain/operations'

const stateLabel: Record<StepState, string> = {
  done: 'Realizado',
  scheduled: 'Programado',
  cancelled: 'Cancelado',
}
const stateStyle: Record<StepState, string> = {
  done: 'border-[#c6e8d8] bg-[#e6f4ee] text-[#1e654b]',
  scheduled: 'border-border bg-background text-muted-foreground border-dashed',
  cancelled: 'border-border bg-muted text-muted-foreground line-through',
}
const StateIcon = ({ state }: { state: StepState }) => {
  const Icon = state === 'done' ? Check : state === 'cancelled' ? X : Clock3
  return (
    <span
      className={'grid size-6 shrink-0 place-items-center rounded-full border ' + stateStyle[state]}
    >
      <Icon size={13} aria-hidden="true" />
    </span>
  )
}

export function remainingLabel(ms: number) {
  const minutes = Math.max(1, Math.ceil(ms / 60_000))
  if (minutes < 60) return minutes + ' min'
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return hours + ' h ' + (minutes % 60) + ' min'
  return Math.floor(hours / 24) + ' d ' + (hours % 24) + ' h'
}

const statusBadge = { pending: 'warning', confirmed: 'success', denied: 'danger' } as const
const simulations = [
  { label: '+24 h', ms: DAY },
  { label: '+48 h', ms: 2 * DAY },
  { label: '+7 días', ms: 7 * DAY },
] as const

export function ConfirmationPanel({
  confirmation,
  now,
  clockOffsetMs,
  onAdvance,
}: {
  confirmation: Confirmation
  now: number
  clockOffsetMs: number
  /** Solo se pasa a administración: mueve el reloj de la demo. */
  onAdvance?: (ms: number) => void
}) {
  const history = confirmationHistory(confirmation)
  const pending = confirmation.status === 'pending'
  const next = confirmation.steps
    .filter((s) => s.state === 'scheduled')
    .sort((a, b) => a.dueAt - b.dueAt)[0]
  const progress = Math.min(1, Math.max(0, (now - confirmation.requestedAt) / (7 * DAY)))
  const cells = [
    { id: 'requested', title: 'Solicitud', at: confirmation.requestedAt, state: 'done' as const },
    ...confirmation.steps.map((s) => {
      const plan = stepPlan.find((p) => p.kind === s.kind)
      return {
        id: s.kind,
        title:
          s.kind === 'expiry'
            ? 'Fecha límite · ' + plan?.offset
            : plan?.label + ' · ' + plan?.offset,
        at: s.state === 'done' ? (s.doneAt ?? s.dueAt) : s.dueAt,
        state: s.state,
      }
    }),
  ]
  return (
    <section
      className="border-border grid gap-4 border-t p-4 sm:p-5"
      aria-label="Confirmación del cliente"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Confirmación del cliente</h3>
        <Badge variant={statusBadge[confirmation.status]}>
          {statusLabels[confirmation.status]}
        </Badge>
      </div>
      {pending && next ? (
        <p className="text-sm">
          {next.kind === 'expiry' ? 'Se denegará automáticamente' : 'Próximo aviso'} en{' '}
          <strong className="tabular-nums">{remainingLabel(next.dueAt - now)}</strong>
          <span className="text-muted-foreground"> · {formatMoment(next.dueAt)}</span>
        </p>
      ) : confirmation.resolvedAt ? (
        <p className="text-muted-foreground text-sm">
          {confirmation.resolvedBy === 'automatic'
            ? 'Denegada automáticamente el '
            : 'Resuelta manualmente el '}
          {formatMoment(confirmation.resolvedAt)}.
        </p>
      ) : null}
      <div>
        <div
          className="bg-muted relative h-1.5 rounded-full"
          role="progressbar"
          aria-label="Tiempo transcurrido sobre el plazo de 7 días"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <div
            className={
              'h-full rounded-full ' +
              (confirmation.status === 'denied' ? 'bg-[#a7323f]' : 'bg-primary')
            }
            style={{ width: (pending ? progress : 1) * 100 + '%' }}
          />
          {[1, 2].map((day) => (
            <span
              key={day}
              aria-hidden="true"
              className="bg-background border-border absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border"
              style={{ left: (day / 7) * 100 + '%' }}
            />
          ))}
        </div>
        <p className="text-muted-foreground mt-1.5 flex justify-between text-[11px]">
          <span>Solicitud</span>
          <span>24 h · 48 h</span>
          <span>7 días</span>
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {cells.map((cell) => (
          <div key={cell.id} className="bg-muted/70 min-w-0 rounded-lg p-2.5">
            <dt className="text-muted-foreground flex items-center gap-1.5 text-[11px] leading-4">
              <StateIcon state={cell.state} />
              <span className="min-w-0">{cell.title}</span>
            </dt>
            <dd
              className={
                'mt-1.5 text-xs font-semibold tabular-nums ' +
                (cell.state === 'cancelled' ? 'text-muted-foreground line-through' : '')
              }
            >
              {formatMoment(cell.at)}
            </dd>
          </div>
        ))}
      </dl>
      <div>
        <h4 className="text-xs font-semibold">Historial de la confirmación</h4>
        <ol className="mt-2 grid gap-2">
          {history.map((entry) => (
            <li key={entry.id} className="flex items-start gap-2.5 text-xs leading-5">
              <StateIcon state={entry.state} />
              <div className="min-w-0 flex-1">
                <p
                  className={
                    entry.state === 'cancelled' ? 'text-muted-foreground line-through' : ''
                  }
                >
                  {entry.title}
                </p>
                <p className="text-muted-foreground tabular-nums">
                  {formatMoment(entry.at)} · {stateLabel[entry.state]}
                </p>
              </div>
              {entry.kind === 'expiry' && entry.state === 'done' ? (
                <Ban size={14} aria-hidden="true" className="mt-1 shrink-0 text-[#a7323f]" />
              ) : null}
            </li>
          ))}
        </ol>
      </div>
      <p className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
        <MailCheck size={13} aria-hidden="true" /> Correos simulados: no se envía ningún mensaje
        real.
      </p>
      {onAdvance ? (
        <div className="border-border flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-2.5">
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
            <FlaskConical size={14} aria-hidden="true" /> Simular paso del tiempo
          </span>
          {simulations.map((s) => (
            <Button key={s.label} size="sm" variant="outline" onPress={() => onAdvance(s.ms)}>
              {s.label}
            </Button>
          ))}
          {clockOffsetMs !== 0 ? (
            <Button size="sm" variant="ghost" onPress={() => onAdvance(0)}>
              Hora real
            </Button>
          ) : null}
          {clockOffsetMs !== 0 ? (
            <span className="text-muted-foreground text-[11px]">
              Reloj adelantado {remainingLabel(clockOffsetMs)}
            </span>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

import {
  Button,
  Card,
  CardContent,
  FormDialog,
  SelectField,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextField,
  toast,
} from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  Check,
  Globe2,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  Send,
  X,
} from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'

import { canChange, canOpen, useDemoAuth } from '@/features/access'

import { useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import { statusLabels } from '../domain/confirmation'
import {
  defaultPaymentMethod,
  paymentMethodOption,
  paymentMethods,
  type PaymentMethod,
} from '../domain/external-payment'
import { isBooked, money, shortDate, suggestedDeposit, type Service } from '../domain/operations'
import { ConfirmationPanel } from './confirmation-panel'
import { RouteLabel, StatusBadge } from './operation-primitives'
import { QuotePrint } from './quote-print'
import { RequestManageActions } from './request-manage'
import { TariffBreakdownRows } from './tariff-breakdown'
import { TripEditor } from './trip-editor'

const channelIcons = { Correo: Mail, WhatsApp: MessageCircle, Web: Globe2, Teléfono: Phone }

/** Panel lateral con los datos clave y la actividad, siempre a la vista. */
function RequestAside({ service }: { service: Service }) {
  const { trip } = service
  const rows: [string, string][] = [
    ['Referencia', service.reference],
    ['Canal', service.channel],
    ['Recibida', service.received],
    ['Fecha del viaje', trip.date ? shortDate(trip.date) : '—'],
    ['Horario', trip.departure ? trip.departure + (trip.arrival ? '–' + trip.arrival : '') : '—'],
    ['Viajeros', trip.passengers ? String(trip.passengers) : '—'],
    ['Importe', service.quoteCents ? money(service.quoteCents) : '—'],
  ]
  return (
    <aside className="no-print grid min-w-0 content-start gap-3">
      <Card variant="flat" className="border-border bg-background gap-0 rounded-xl border py-0">
        <CardContent className="grid gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Datos</h3>
            <StatusBadge stage={service.stage} />
          </div>
          <dl className="grid gap-2 text-xs">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {trip.origin && trip.destination ? (
            <p className="border-border border-t pt-3 text-xs font-semibold">
              <RouteLabel trip={trip} />
            </p>
          ) : null}
        </CardContent>
      </Card>
      <Card variant="flat" className="border-border bg-background gap-0 rounded-xl border py-0">
        <CardContent className="grid gap-3 p-4">
          <h3 className="text-sm font-semibold">Actividad</h3>
          <ol className="grid gap-2.5" aria-label="Actividad reciente">
            {service.events.slice(0, 6).map((event, index) => (
              <li
                key={event.date + String(index)}
                className="border-border border-l-2 pl-3 text-xs leading-5"
              >
                <p className="font-medium">{event.title}</p>
                <p className="text-muted-foreground">{event.date}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </aside>
  )
}

export function RequestDetail({ service }: { service: Service }) {
  const booked = isBooked(service)
  const { account } = useDemoAuth()
  const canSeeTraffic = account ? canOpen(account, '/trafico') : false
  const { workspace, now, advanceClock } = useWorkspace()
  const { error, run, pending } = useServiceAction(service.reference)
  const [edit, setEdit] = useState(false)
  const [tab, setTab] = useState('summary')
  const [payment, setPayment] = useState<number | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(defaultPaymentMethod)
  const paymentSubmitted = useRef(false)
  const quote = service.quoteCents ?? 0
  const ChannelIcon = channelIcons[service.channel]

  function savePayment(event: FormEvent<HTMLFormElement>) {
    if (payment === null || paymentSubmitted.current) return
    const value = new FormData(event.currentTarget).get('payment')
    if (typeof value !== 'string') return
    paymentSubmitted.current = true
    void run({
      kind: 'payment',
      cents: Math.round(Number(value.replace(',', '.')) * 100),
      expectedPayments: payment,
      method: paymentMethod,
    }).then((saved) => {
      if (saved) {
        setPayment(null)
        toast({ title: 'Pago registrado', variant: 'success' })
      } else paymentSubmitted.current = false
    })
  }
  return (
    <div className="grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <Card
        variant="flat"
        className="no-print border-border bg-background min-w-0 gap-0 rounded-xl border py-0"
      >
        <CardContent className="p-0">
          <header className="flex flex-wrap justify-between gap-2 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs font-medium tabular-nums">
                {service.reference}
              </p>
              <h2 className="text-lg font-bold tracking-tight wrap-anywhere">{service.customer}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge stage={service.stage} />
              <RequestManageActions service={service} />
            </div>
          </header>
          <Tabs selectedKey={tab} onSelectionChange={(key) => setTab(String(key))}>
            <TabsList aria-label="Secciones de la solicitud" className="mx-4 sm:mx-5">
              <TabsTrigger id="summary">Resumen</TabsTrigger>
              {service.confirmation ? (
                <TabsTrigger id="confirmation">Confirmación</TabsTrigger>
              ) : null}
              <TabsTrigger id="history">Historial · {service.events.length}</TabsTrigger>
            </TabsList>
            <TabsContent id="summary" className="grid gap-3 py-3">
              {service.message ? (
                <section
                  aria-label="Consulta original"
                  className="bg-muted/70 mx-4 mb-3 rounded-lg p-3 sm:mx-5"
                >
                  <p className="text-muted-foreground mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                    <ChannelIcon size={14} aria-hidden="true" />
                    {service.channel} <span aria-hidden="true">·</span> {service.received}
                  </p>
                  <p className="text-sm leading-6 wrap-anywhere whitespace-pre-line">
                    {service.message}
                  </p>
                </section>
              ) : null}
              {service.stage === 'new' || edit ? (
                <TripEditor
                  key={service.reference + service.stage}
                  service={service}
                  pending={pending}
                  onSave={(trip, cents, pricingKind) => {
                    return run({
                      kind: 'quote',
                      trip,
                      cents,
                      ...(pricingKind ? { pricingKind } : {}),
                    }).then((saved) => {
                      if (saved) {
                        setEdit(false)
                        toast({ title: 'Presupuesto guardado', variant: 'success' })
                      }
                      return saved
                    })
                  }}
                />
              ) : null}
              {service.stage !== 'new' ? (
                <section
                  className="border-border grid gap-3 border-t px-4 py-3 sm:px-5"
                  aria-label="Presupuesto y reserva"
                >
                  {quote > 0 && (
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">
                          <RouteLabel trip={service.trip} />
                        </p>
                        <p className="text-muted-foreground mt-1 text-xs">
                          {shortDate(service.trip.date)} · {service.trip.departure} ·{' '}
                          {service.trip.passengers} viajeros
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-muted-foreground text-xs">Total del servicio</p>
                        <p className="text-lg font-bold tabular-nums">{money(quote)}</p>
                      </div>
                    </div>
                  )}
                  {quote > 0 && service.quotePricing?.kind === 'tariff' ? (
                    <div className="bg-muted/50 rounded-md p-2.5">
                      <TariffBreakdownRows pricing={service.quotePricing} />
                    </div>
                  ) : quote > 0 ? (
                    <p className="text-muted-foreground text-xs">
                      {service.quotePricing?.kind === 'manual'
                        ? 'Importe manual'
                        : 'Importe guardado'}{' '}
                      · sin desglose
                    </p>
                  ) : null}
                  {service.confirmation ? (
                    <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                      Confirmación del cliente:{' '}
                      <strong className="text-foreground font-semibold">
                        {statusLabels[service.confirmation.status]}
                      </strong>
                      <button
                        type="button"
                        className="text-primary font-semibold underline-offset-2 hover:underline"
                        onClick={() => setTab('confirmation')}
                      >
                        Ver plazos y avisos
                      </button>
                    </p>
                  ) : null}
                  {service.stage === 'denied' ? (
                    <p className="text-muted-foreground text-xs">
                      Solicitud denegada: los avisos pendientes se han cancelado.
                    </p>
                  ) : null}
                  {booked ? (
                    <dl className="bg-muted/70 grid grid-cols-3 gap-2 rounded-lg p-2.5 text-xs">
                      <div>
                        <dt className="text-muted-foreground">Anticipo inicial</dt>
                        <dd className="mt-1 font-semibold tabular-nums">
                          {money(service.advanceCents ?? suggestedDeposit(quote))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Pagado</dt>
                        <dd className="mt-1 font-semibold tabular-nums">
                          {money(service.payments)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Pendiente</dt>
                        <dd className="mt-1 font-semibold tabular-nums">
                          {money(quote - service.payments)}
                        </dd>
                      </div>
                    </dl>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="ghost" onPress={() => window.print()}>
                      <Printer aria-hidden="true" size={14} /> Imprimir presupuesto
                    </Button>
                    {service.stage === 'draft' ? (
                      <>
                        <Button
                          size="sm"
                          isPending={pending}
                          pendingLabel="Registrando…"
                          onPress={() => void run({ kind: 'send' })}
                        >
                          <Send size={14} aria-hidden="true" /> Registrar envío
                        </Button>
                        {!edit && (
                          <Button size="sm" variant="outline" onPress={() => setEdit(true)}>
                            Editar presupuesto
                          </Button>
                        )}
                      </>
                    ) : null}
                    {service.stage === 'quoted' ? (
                      <>
                        <Button
                          size="sm"
                          isPending={pending}
                          pendingLabel="Confirmando…"
                          onPress={() => void run({ kind: 'accept' })}
                        >
                          <Check size={15} aria-hidden="true" /> Confirmar reserva
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          isDisabled={pending}
                          onPress={() => void run({ kind: 'deny' })}
                        >
                          <X size={15} aria-hidden="true" /> Denegar
                        </Button>
                        {!edit && (
                          <Button size="sm" variant="outline" onPress={() => setEdit(true)}>
                            Revisar presupuesto
                          </Button>
                        )}
                      </>
                    ) : null}
                    {booked ? (
                      <>
                        {canSeeTraffic ? (
                          <Link
                            to="/trafico"
                            search={{ ref: service.reference }}
                            className="bg-primary text-primary-foreground inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold"
                          >
                            Abrir en Tráfico <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        ) : (
                          <span className="text-muted-foreground text-xs">
                            Reserva disponible para Tráfico.
                          </span>
                        )}
                        {service.payments < quote && canChange(account, 'payment') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() => {
                              paymentSubmitted.current = false
                              setPaymentMethod(defaultPaymentMethod)
                              setPayment(service.payments)
                            }}
                          >
                            Registrar pago externo
                          </Button>
                        )}
                        {!edit && service.stage === 'booked' && (
                          <Button size="sm" variant="ghost" onPress={() => setEdit(true)}>
                            Revisar datos
                          </Button>
                        )}
                      </>
                    ) : null}
                  </div>
                </section>
              ) : null}
              {error && payment === null ? (
                <p
                  role="alert"
                  className="mx-4 rounded-md bg-[#fff0f2] px-3 py-2 text-sm text-[#8e2533] sm:mx-5"
                >
                  {error}
                </p>
              ) : null}
            </TabsContent>
            {service.confirmation ? (
              <TabsContent id="confirmation" className="[&>section]:border-t-0">
                <ConfirmationPanel
                  confirmation={service.confirmation}
                  now={now}
                  clockOffsetMs={workspace.clockOffsetMs}
                  onAdvance={account?.role === 'admin' ? advanceClock : undefined}
                />
              </TabsContent>
            ) : null}
            <TabsContent id="history" className="px-4 py-4 sm:px-5">
              <ol className="grid gap-3" aria-label="Historial de la solicitud">
                {service.events.map((event, index) => (
                  <li
                    key={event.date + String(index)}
                    className="border-border border-l-2 pl-3 text-sm leading-5"
                  >
                    <p>{event.title}</p>
                    <p className="text-muted-foreground text-xs">{event.date}</p>
                  </li>
                ))}
              </ol>
            </TabsContent>
          </Tabs>
        </CardContent>
        <FormDialog
          open={payment !== null}
          onOpenChange={(open) => {
            if (!open) setPayment(null)
          }}
          title="Registrar pago externo"
          submitLabel="Guardar pago"
          pendingLabel="Guardando…"
          isPending={pending}
          cancelLabel="Cancelar"
          onSubmit={savePayment}
        >
          <p className="text-muted-foreground text-sm">
            Anota un pago recibido fuera de la aplicación.
          </p>
          <TextField
            name="payment"
            label="Importe cobrado"
            placeholder="0,00"
            prefix="€"
            description={'Pendiente de cobro: ' + money(quote - service.payments) + '.'}
            autoComplete="off"
            inputMode="decimal"
            type="number"
            min={0.01}
            max={(quote - service.payments) / 100}
            step={0.01}
            required
          />
          <SelectField
            label="Método de pago"
            items={paymentMethods}
            getItemKey={(item) => item.id}
            getItemLabel={(item) => item.label}
            value={paymentMethod}
            onChange={(value) => {
              const option = paymentMethodOption(value)
              if (option) setPaymentMethod(option.id)
            }}
          />
          {error ? (
            <p role="alert" className="text-sm text-[#8e2533]">
              {error}
            </p>
          ) : null}
        </FormDialog>
      </Card>
      <RequestAside service={service} />
      <QuotePrint service={service} />
    </div>
  )
}

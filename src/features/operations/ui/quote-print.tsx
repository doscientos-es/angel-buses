import { money, shortDate, type Service } from '../domain/operations'
import { RouteLabel } from './operation-primitives'
import { TariffBreakdownRows } from './tariff-breakdown'

export function QuotePrint({ service }: { service: Service }) {
  if (!service.quoteCents) return null
  return (
    <article className="demo-paper quote-print p-6">
      <strong className="text-xl font-extrabold">Torres Bus</strong>
      <div className="border-border mt-6 border-y py-3">
        <h2 className="text-xl font-bold">Presupuesto {service.reference}</h2>
        <p className="mt-1 text-sm font-medium">{service.customer}</p>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Trayecto</dt>
          <dd className="mt-1 font-semibold">
            <RouteLabel trip={service.trip} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Fecha y horario</dt>
          <dd className="mt-1 font-semibold">
            {shortDate(service.trip.date)} · {service.trip.departure}–{service.trip.arrival}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Grupo</dt>
          <dd className="mt-1 font-semibold">{service.trip.passengers} viajeros</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Total del servicio</dt>
          <dd className="mt-1 text-xl font-bold tabular-nums">{money(service.quoteCents)}</dd>
        </div>
      </dl>
      {service.quotePricing?.kind === 'tariff' ? (
        <div className="border-border mt-4 border-t pt-3">
          <TariffBreakdownRows pricing={service.quotePricing} />
        </div>
      ) : null}
      <p className="border-border text-muted-foreground mt-8 border-t pt-3 text-xs">
        Documento de ejemplo. No constituye una oferta comercial.
      </p>
    </article>
  )
}

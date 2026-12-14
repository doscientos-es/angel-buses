import { money } from '../domain/operations'
import type { TariffBreakdown } from '../domain/quote-pricing'

export function TariffBreakdownRows({ pricing }: { pricing: TariffBreakdown }) {
  return (
    <dl className="grid gap-1 text-xs">
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted-foreground">Base del servicio</dt>
        <dd className="shrink-0 font-medium tabular-nums">{money(pricing.baseCents)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted-foreground">
          {pricing.kilometers} km × {money(pricing.rateCents)}/km
        </dt>
        <dd className="shrink-0 font-medium tabular-nums">{money(pricing.distanceCents)}</dd>
      </div>
    </dl>
  )
}

export type TariffBreakdown = {
  kind: 'tariff'
  baseCents: number
  kilometers: number
  rateCents: number
  distanceCents: number
  totalCents: number
}

export type QuotePricing = TariffBreakdown | { kind: 'manual' }
export type QuotePricingKind = QuotePricing['kind']

/** The existing demo tariff, expressed in cents so the parts add up to the exact total. */
export function tripTariff({
  kilometers,
  passengers,
}: {
  kilometers: number
  passengers: number
}): TariffBreakdown {
  const baseCents = 9500
  const rateCents = passengers > 24 ? 165 : 126
  const distanceCents = Math.round(kilometers * rateCents)
  return {
    kind: 'tariff',
    baseCents,
    kilometers,
    rateCents,
    distanceCents,
    totalCents: baseCents + distanceCents,
  }
}

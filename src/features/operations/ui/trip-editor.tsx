import { Button, TextField } from '@doscientos/ui'
import { Sparkles } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'

import { localAssistant, simulateLatency } from '../application/service-hooks'
import { money, type Service, type Trip } from '../domain/operations'
import { hasSameQuote } from '../domain/quote'
import { tripTariff, type QuotePricingKind } from '../domain/quote-pricing'
import { TariffBreakdownRows } from './tariff-breakdown'

export function TripEditor({
  service,
  onSave,
  pending = false,
}: {
  service: Service
  onSave: (trip: Trip, cents: number, pricingKind?: QuotePricingKind) => Promise<boolean>
  pending?: boolean
}) {
  const [trip, setTrip] = useState<Trip>(service.trip)
  const [amount, setAmount] = useState(service.quoteCents ? String(service.quoteCents / 100) : '')
  const [pricingKind, setPricingKind] = useState(service.quotePricing?.kind)
  const [show, setShow] = useState(service.stage === 'draft' || Boolean(service.trip.origin))
  const [assisted, setAssisted] = useState(false)
  const [extracting, setExtracting] = useState(false)
  const submitted = useRef(false)
  const cents = Math.round(Number(amount.replace(',', '.')) * 100)
  const tariff = trip.kilometers > 0 && trip.passengers > 0 ? tripTariff(trip) : null
  const canSave = !hasSameQuote(service, trip, cents) || pricingKind !== service.quotePricing?.kind
  const field = (key: keyof Trip, value: string | number) => {
    if ((key === 'passengers' || key === 'kilometers') && value !== trip[key])
      setPricingKind('manual')
    setTrip((previous) => ({ ...previous, [key]: value }))
  }
  function applyTariff(totalCents: number) {
    setAmount(String(totalCents / 100))
    setPricingKind('tariff')
  }
  async function assist() {
    if (extracting) return
    setExtracting(true)
    setAssisted(false)
    await simulateLatency('ai')
    const suggested = localAssistant.extract(service.message)
    setTrip(suggested)
    if (suggested.kilometers > 0 && suggested.passengers > 0)
      applyTariff(tripTariff(suggested).totalCents)
    else {
      setAmount('')
      setPricingKind(undefined)
    }
    setShow(true)
    setAssisted(true)
    setExtracting(false)
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitted.current || pending || extracting || !canSave) return
    submitted.current = true
    void onSave(trip, cents, pricingKind).finally(() => {
      submitted.current = false
    })
  }
  return (
    <section className="border-border border-t px-4 py-4 sm:px-5" aria-labelledby="quote-review">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="quote-review" className="text-sm font-semibold">
          Datos del presupuesto
        </h3>
        <div className="flex flex-wrap gap-2">
          {!show ? (
            <Button size="sm" variant="ghost" onPress={() => setShow(true)}>
              Rellenar a mano
            </Button>
          ) : null}
          <Button
            size="sm"
            variant={show ? 'outline' : 'default'}
            isPending={extracting}
            pendingLabel="Analizando mensaje…"
            onPress={() => void assist()}
          >
            <Sparkles aria-hidden="true" size={15} /> Extraer datos con IA
          </Button>
        </div>
      </div>
      {extracting ? (
        <p role="status" className="text-muted-foreground mt-2 text-xs">
          La IA está leyendo la solicitud y buscando fecha, ruta, horas y viajeros…
        </p>
      ) : null}
      {assisted && !extracting ? (
        <p role="status" className="text-muted-foreground mt-2 text-xs">
          Datos extraídos. Revísalos antes de guardar.
        </p>
      ) : null}
      {show ? (
        <form
          className="mt-4 grid min-w-0 gap-3"
          onSubmit={submit}
          aria-busy={extracting || pending}
        >
          <div className="grid min-w-0 grid-cols-2 gap-3">
            <TextField
              name="origin"
              label="Origen"
              placeholder="P. ej. Mataró"
              autoComplete="off"
              required
              value={trip.origin}
              onChange={(v) => field('origin', v)}
            />
            <TextField
              name="destination"
              label="Destino"
              placeholder="P. ej. Girona"
              autoComplete="off"
              required
              value={trip.destination}
              onChange={(v) => field('destination', v)}
            />
            <div className="col-span-2 sm:col-span-1">
              <TextField
                name="date"
                label="Fecha de servicio"
                type="date"
                required
                value={trip.date}
                onChange={(v) => field('date', v)}
              />
            </div>
            <div className="hidden sm:block" />
            <TextField
              name="departure"
              label="Hora de salida"
              type="time"
              required
              value={trip.departure}
              onChange={(v) => field('departure', v)}
            />
            <TextField
              name="arrival"
              label="Hora de regreso"
              description="Posterior a la salida."
              type="time"
              required
              value={trip.arrival}
              onChange={(v) => field('arrival', v)}
            />
            <TextField
              name="passengers"
              label="Viajeros"
              placeholder="P. ej. 46"
              inputMode="numeric"
              autoComplete="off"
              type="number"
              min={1}
              max={1000}
              required
              value={String(trip.passengers || '')}
              onChange={(v) => field('passengers', Number(v))}
            />
            <TextField
              name="km"
              label="Kilómetros"
              placeholder="P. ej. 144"
              description="Ida y vuelta."
              inputMode="numeric"
              autoComplete="off"
              suffix="km"
              type="number"
              min={1}
              max={5000}
              required
              value={String(trip.kilometers || '')}
              onChange={(v) => field('kilometers', Number(v))}
            />
          </div>
          <div className="border-border flex flex-wrap items-end justify-between gap-2 border-t pt-3">
            <div className="grid w-full min-w-0 gap-3">
              <TextField
                className="w-36"
                name="amount"
                label="Total del servicio"
                placeholder="0,00"
                prefix="€"
                autoComplete="off"
                inputMode="decimal"
                required
                value={amount}
                onChange={(value) => {
                  setAmount(value)
                  setPricingKind('manual')
                }}
              />
              {tariff ? (
                <div className="bg-muted/50 grid gap-2 rounded-md p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {pricingKind === 'tariff' ? 'Tarifa aplicada' : 'Referencia de tarifa'}
                    </p>
                    {pricingKind !== 'tariff' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        type="button"
                        onPress={() => applyTariff(tariff.totalCents)}
                      >
                        Usar {money(tariff.totalCents)}
                      </Button>
                    ) : null}
                  </div>
                  <TariffBreakdownRows
                    pricing={
                      pricingKind === 'tariff' &&
                      cents === service.quoteCents &&
                      service.quotePricing?.kind === 'tariff'
                        ? service.quotePricing
                        : tariff
                    }
                  />
                  {pricingKind === 'manual' ? (
                    <p className="text-muted-foreground text-xs">
                      El total introducido a mano no aplica este desglose.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {!canSave ? <span className="text-muted-foreground text-xs">Sin cambios</span> : null}
              <Button
                type="submit"
                size="sm"
                isPending={pending}
                pendingLabel="Guardando…"
                isDisabled={extracting || !canSave}
              >
                Guardar presupuesto
              </Button>
            </div>
          </div>
        </form>
      ) : null}
    </section>
  )
}

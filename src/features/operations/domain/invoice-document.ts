import { DAY } from './confirmation'
import { invoiceLabels, shortDate, type DemoInvoice, type Service } from './operations'

/** Datos fijos de ejemplo del emisor: se sustituirán por los reales al conectar contabilidad. */
export const issuer = {
  name: 'Torres Bus Autocares, S.L.',
  taxId: 'B-12345678',
  address: ['Carrer de la Indústria, 25', '08302 Mataró (Barcelona)'],
  phone: '+34 937 000 000',
  email: 'administracion@torresbus.example',
  registry: 'Inscrita en el Registro Mercantil de Barcelona, tomo 0000, folio 00, hoja B-000000.',
  iban: 'ES91 2100 0418 4502 0005 1332',
} as const

/** Transporte discrecional de viajeros: IVA reducido del 10 %. */
export const VAT_RATE = 0.1
const PAYMENT_DAYS = 30

const clientAddresses = [
  ['Carrer Major, 12', '08301 Mataró'],
  ['Av. del Mar, 48', '08911 Badalona'],
  ['Plaça de la Vila, 3', '08400 Granollers'],
  ['Carrer de Sabadell, 77', '08201 Sabadell'],
  ['Passeig de Gràcia, 101', '08008 Barcelona'],
  ['Carrer Nou, 9', '17001 Girona'],
] as const

export type InvoiceLine = { description: string; detail?: string; baseCents: number }
export type InvoiceDocument = {
  number: string
  kindLabel: string
  issueDate: string
  dueDate: string
  client: { name: string; taxId: string; address: readonly string[] }
  lines: InvoiceLine[]
  baseCents: number
  vatCents: number
  totalCents: number
  notes: string[]
}

const asDate = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** Desglosa un total con IVA incluido en base imponible y cuota. */
export function splitVat(totalCents: number) {
  const baseCents = Math.round(totalCents / (1 + VAT_RATE))
  return { baseCents, vatCents: totalCents - baseCents }
}

export function buildInvoiceDocument(service: Service, invoice: DemoInvoice): InvoiceDocument {
  const seed = Number(service.reference.slice(3)) || 0
  const { trip } = service
  const issuedAt = invoice.issuedAt ?? Date.parse(trip.date + 'T12:00:00Z')
  const route = [trip.origin, trip.destination].filter(Boolean).join(' – ')
  const detail =
    shortDate(trip.date) +
    ' · salida ' +
    trip.departure +
    ' · regreso ' +
    trip.arrival +
    ' · ' +
    trip.passengers +
    ' viajeros · ' +
    trip.kilometers +
    ' km'
  const concept = {
    single: 'Servicio de transporte discrecional de viajeros',
    deposit: 'Anticipo a cuenta del servicio de transporte discrecional de viajeros',
    balance: 'Saldo del servicio de transporte discrecional de viajeros',
  }[invoice.kind]
  const { baseCents, vatCents } = splitVat(invoice.cents)
  const notes = ['Servicio ' + service.reference + '.']
  if (invoice.kind === 'balance') {
    const earlier = service.invoices.find((row) => row.kind === 'deposit')
    if (earlier) notes.push('Descuenta el anticipo facturado en ' + earlier.id + '.')
  }
  if (invoice.kind === 'deposit')
    notes.push('El saldo restante se facturará al finalizar el servicio.')
  return {
    number: invoice.id,
    kindLabel: invoiceLabels[invoice.kind],
    issueDate: asDate(issuedAt),
    dueDate: asDate(issuedAt + PAYMENT_DAYS * DAY),
    client: {
      name: service.customer,
      taxId: 'G' + String(60000000 + seed * 137).slice(0, 8),
      address: clientAddresses[seed % clientAddresses.length] ?? clientAddresses[0],
    },
    lines: [{ description: concept + ' ' + route, detail, baseCents }],
    baseCents,
    vatCents,
    totalCents: invoice.cents,
    notes,
  }
}

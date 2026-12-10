import { invoiceLabels, type Service } from './operations'

/** Una fila por factura generada: es la tabla que se ve en pantalla y la que se exporta. */
export type InvoiceRow = {
  id: string
  kind: string
  customer: string
  reference: string
  serviceDate: string
  route: string
  cents: number
}

export const invoiceRows = (services: Service[]): InvoiceRow[] =>
  services
    .flatMap((s) =>
      s.invoices.map((i) => ({
        id: i.id,
        kind: invoiceLabels[i.kind],
        customer: s.customer,
        reference: s.reference,
        serviceDate: s.trip.date,
        route: [s.trip.origin, s.trip.destination].filter(Boolean).join(' - '),
        cents: i.cents,
      })),
    )
    .sort((a, b) => a.serviceDate.localeCompare(b.serviceDate) || a.id.localeCompare(b.id))

const header = [
  'Factura',
  'Tipo',
  'Cliente',
  'Servicio',
  'Fecha del servicio',
  'Trayecto',
  'Importe EUR',
]
/** Evita que Excel interprete una celda como fórmula. */
const cell = (value: string) =>
  '"' + (/^[=+\-@\t\r]/u.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'

/** CSV con `;` y coma decimal, listo para abrir en Excel o importar en el programa contable. */
export function invoicesCsv(rows: InvoiceRow[]) {
  return [
    header,
    ...rows.map((r) => [
      r.id,
      r.kind,
      r.customer,
      r.reference,
      r.serviceDate,
      r.route,
      (r.cents / 100).toFixed(2).replace('.', ','),
    ]),
  ]
    .map((line) => line.map(cell).join(';'))
    .join('\r\n')
}

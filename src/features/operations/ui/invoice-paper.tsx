import type { ReactNode } from 'react'

import {
  VAT_RATE,
  buildInvoiceDocument,
  issuer,
  type InvoiceDocument,
} from '../domain/invoice-document'
import { money, type DemoInvoice, type Service } from '../domain/operations'

const day = (iso: string) => iso.split('-').reverse().join('/')

function Party({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="border-b border-neutral-300 pb-1 text-[9px] font-bold tracking-wider text-neutral-500 uppercase">
        {title}
      </h3>
      <div className="mt-2 grid gap-0.5 text-[11px] leading-4 text-neutral-800">{children}</div>
    </section>
  )
}

function Totals({ doc }: { doc: InvoiceDocument }) {
  const rows: [string, string][] = [
    ['Base imponible', money(doc.baseCents)],
    ['IVA ' + VAT_RATE * 100 + ' %', money(doc.vatCents)],
  ]
  return (
    <dl className="ml-auto grid w-64 gap-1 text-[11px] text-neutral-800">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-neutral-600">{label}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
      <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 border-neutral-800 pt-2">
        <dt className="text-xs font-bold">Total factura</dt>
        <dd className="text-base font-bold tabular-nums">{money(doc.totalCents)}</dd>
      </div>
    </dl>
  )
}

/** Factura en formato A4 (210 × 297 mm). Los datos del emisor y del cliente son de ejemplo. */
export function InvoicePaper({ service, invoice }: { service: Service; invoice: DemoInvoice }) {
  const doc = buildInvoiceDocument(service, invoice)
  return (
    <div className="invoice-scroll bg-muted/60 mt-4 overflow-x-auto rounded-xl p-3 sm:p-6">
      <article
        className="invoice-sheet mx-auto flex flex-col bg-white text-neutral-900 shadow-md"
        aria-label={doc.kindLabel + ' ' + doc.number}
      >
        <header className="flex items-start justify-between gap-8">
          <div>
            <p className="text-2xl font-extrabold tracking-tighter text-[#343d9a]">Torres Bus</p>
            <div className="mt-3 grid gap-0.5 text-[11px] leading-4 text-neutral-700">
              <p className="font-semibold text-neutral-900">{issuer.name}</p>
              <p>NIF {issuer.taxId}</p>
              {issuer.address.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p>
                {issuer.phone} · {issuer.email}
              </p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-3xl font-light tracking-wide text-neutral-800 uppercase">
              {invoice.kind === 'single' ? 'Factura' : doc.kindLabel}
            </h2>
            <p className="mt-2 text-sm font-bold tabular-nums">Nº {doc.number}</p>
          </div>
        </header>

        <div className="mt-8 grid grid-cols-2 gap-8">
          <Party title="Facturar a">
            <p className="text-xs font-bold">{doc.client.name}</p>
            <p>NIF {doc.client.taxId}</p>
            {doc.client.address.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </Party>
          <Party title="Datos de la factura">
            <p>
              <span className="inline-block w-32 text-neutral-500">Fecha de emisión</span>
              <span className="font-semibold tabular-nums">{day(doc.issueDate)}</span>
            </p>
            <p>
              <span className="inline-block w-32 text-neutral-500">Fecha de vencimiento</span>
              <span className="font-semibold tabular-nums">{day(doc.dueDate)}</span>
            </p>
            <p>
              <span className="inline-block w-32 text-neutral-500">Forma de pago</span>
              <span className="font-semibold">Transferencia bancaria</span>
            </p>
            <p>
              <span className="inline-block w-32 text-neutral-500">Referencia</span>
              <span className="font-semibold tabular-nums">{service.reference}</span>
            </p>
          </Party>
        </div>

        <table className="mt-8 w-full text-left text-[11px]">
          <thead>
            <tr className="border-y border-neutral-800 text-[9px] tracking-wider text-neutral-600 uppercase">
              <th className="py-2 font-bold">Concepto</th>
              <th className="w-14 py-2 text-right font-bold">Uds.</th>
              <th className="w-28 py-2 text-right font-bold">Precio</th>
              <th className="w-28 py-2 text-right font-bold">Importe</th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((line) => (
              <tr key={line.description} className="border-b border-neutral-200 align-top">
                <td className="py-3 pr-4">
                  <p className="font-semibold">{line.description}</p>
                  {line.detail ? <p className="mt-1 text-neutral-500">{line.detail}</p> : null}
                </td>
                <td className="py-3 text-right tabular-nums">1</td>
                <td className="py-3 text-right tabular-nums">{money(line.baseCents)}</td>
                <td className="py-3 text-right font-semibold tabular-nums">
                  {money(line.baseCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6">
          <Totals doc={doc} />
        </div>

        <section className="mt-10 grid gap-1 rounded border border-neutral-300 p-3 text-[11px]">
          <h3 className="text-[9px] font-bold tracking-wider text-neutral-500 uppercase">
            Datos para el pago
          </h3>
          <p>
            <span className="inline-block w-20 text-neutral-500">IBAN</span>
            <span className="font-semibold tabular-nums">{issuer.iban}</span>
          </p>
          <p>
            <span className="inline-block w-20 text-neutral-500">Concepto</span>
            <span className="font-semibold tabular-nums">{doc.number}</span>
          </p>
        </section>

        {doc.notes.length ? (
          <section className="mt-5 text-[11px] leading-4 text-neutral-600">
            <h3 className="text-[9px] font-bold tracking-wider text-neutral-500 uppercase">
              Observaciones
            </h3>
            {doc.notes.map((note) => (
              <p key={note} className="mt-1">
                {note}
              </p>
            ))}
          </section>
        ) : null}

        <footer className="mt-auto border-t border-neutral-300 pt-3 text-[9px] leading-3 text-neutral-500">
          <p>{issuer.registry}</p>
          <p className="mt-1">Documento de demostración con datos ficticios. Sin validez fiscal.</p>
        </footer>
      </article>
    </div>
  )
}

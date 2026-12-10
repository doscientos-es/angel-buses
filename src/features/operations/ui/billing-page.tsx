import {
  Badge,
  Button,
  Card,
  CardContent,
  FormDialog,
  SearchField,
  SelectField,
} from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowDownToLine, ArrowRight, FileText, Printer } from 'lucide-react'
import { useState } from 'react'

import { useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import { invoiceRows, invoicesCsv, type InvoiceRow } from '../domain/invoice-export'
import {
  invoiceLabels,
  invoiceOptions,
  money,
  shortDate,
  type DemoInvoice,
  type InvoiceKind,
  type Service,
} from '../domain/operations'
import { EmptyBlock, RouteLabel, WorkspacePage } from './operation-primitives'

function downloadCsv(rows: InvoiceRow[], filename: string) {
  const text = invoicesCsv(rows)
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Todas las facturas generadas en una sola tabla, con exportación a CSV. */
function InvoiceTable({ services }: { services: Service[] }) {
  const rows = invoiceRows(services)
  const total = rows.reduce((sum, r) => sum + r.cents, 0)
  return (
    <Card
      variant="flat"
      className="no-print border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
    >
      <CardContent className="p-0">
        <div className="border-border flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
          <h2 className="text-sm font-semibold">
            Facturas generadas · {rows.length}
            <span className="text-muted-foreground ml-2 text-xs font-normal tabular-nums">
              {money(total)}
            </span>
          </h2>
          <Button
            size="sm"
            isDisabled={!rows.length}
            onPress={() => downloadCsv(rows, 'facturas-torres-bus.csv')}
          >
            <ArrowDownToLine aria-hidden="true" size={15} /> Exportar CSV
          </Button>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <caption className="sr-only">Facturas generadas</caption>
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  {['Factura', 'Tipo', 'Cliente', 'Servicio', 'Fecha', 'Trayecto'].map((h) => (
                    <th key={h} scope="col" className="px-3 py-2 font-semibold">
                      {h}
                    </th>
                  ))}
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    Importe
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-semibold tabular-nums">
                      <Link
                        to="/facturacion/$ref"
                        params={{ ref: r.reference }}
                        search={{ doc: r.id, q: undefined, fecha: undefined }}
                        className="text-primary"
                      >
                        {r.id}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{r.kind}</td>
                    <td className="max-w-[14rem] truncate px-3 py-2">{r.customer}</td>
                    <td className="px-3 py-2 tabular-nums">{r.reference}</td>
                    <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                      {shortDate(r.serviceDate)}
                    </td>
                    <td className="text-muted-foreground max-w-[14rem] truncate px-3 py-2">
                      {r.route}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">
                      {money(r.cents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted-foreground p-4 text-sm">
            Aún no hay facturas. Prepáralas desde un servicio publicado y aparecerán aquí.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function Document({ service, invoice }: { service: Service; invoice: DemoInvoice }) {
  return (
    <article className="demo-paper border-border bg-background mt-4 grid w-full gap-6 rounded-xl border p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{invoiceLabels[invoice.kind]}</h2>
          <p className="text-muted-foreground mt-1 text-sm">{invoice.id}</p>
        </div>
        <Badge variant="outline">Sin validez fiscal</Badge>
      </div>
      <dl className="bg-muted/60 grid gap-3 rounded-lg p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground text-xs">Cliente</dt>
          <dd className="mt-1 font-semibold">{service.customer}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Servicio</dt>
          <dd className="mt-1 font-semibold">
            {service.reference} · {shortDate(service.trip.date)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Trayecto</dt>
          <dd className="mt-1 font-semibold">
            <RouteLabel trip={service.trip} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Importe</dt>
          <dd className="mt-1 text-lg font-bold tabular-nums">{money(invoice.cents)}</dd>
        </div>
      </dl>
      <div className="no-print flex flex-wrap gap-2">
        <Button size="sm" onPress={() => window.print()}>
          <Printer aria-hidden="true" size={15} /> Imprimir / guardar PDF
        </Button>
        <Button
          size="sm"
          variant="outline"
          onPress={() =>
            downloadCsv(invoiceRows([{ ...service, invoices: [invoice] }]), invoice.id + '.csv')
          }
        >
          <ArrowDownToLine aria-hidden="true" size={15} /> Descargar CSV contable
        </Button>
      </div>
    </article>
  )
}

function Review({
  service,
  selectedInvoice,
  onDocument,
}: {
  service: Service
  selectedInvoice?: string
  onDocument: (id: string) => void
}) {
  const [dialog, setDialog] = useState(false)
  const { run, error, pending } = useServiceAction(service.reference)
  const options = invoiceOptions(service)
  const [kind, setKind] = useState<InvoiceKind>(options[0]?.kind ?? 'single')
  const invoice =
    service.invoices.find((row) => row.id === selectedInvoice) ?? service.invoices.at(-1)
  const current = options.find((o) => o.kind === kind)

  return (
    <>
      <Card
        variant="flat"
        className="no-print border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
      >
        <CardContent className="grid gap-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-muted-foreground text-[11px] font-semibold">{service.reference}</p>
              <h2 className="mt-1 text-lg font-bold">{service.customer}</h2>
            </div>
            <Badge variant="outline">{options.length ? 'Listo para facturar' : 'Facturado'}</Badge>
          </div>
          <dl className="bg-muted/70 grid gap-3 rounded-lg p-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground text-xs">Trayecto</dt>
              <dd className="mt-1 font-semibold">
                <RouteLabel trip={service.trip} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Importe del servicio</dt>
              <dd className="mt-1 font-semibold tabular-nums">{money(service.quoteCents ?? 0)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Pagos externos</dt>
              <dd className="mt-1 font-semibold tabular-nums">{money(service.payments)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Saldo pendiente</dt>
              <dd className="mt-1 font-semibold tabular-nums">
                {money((service.quoteCents ?? 0) - service.payments)}
              </dd>
            </div>
          </dl>
          {options.length ? (
            <div>
              <Button
                size="sm"
                onPress={() => {
                  setKind(options[0]?.kind ?? 'single')
                  setDialog(true)
                }}
              >
                <FileText size={15} aria-hidden="true" /> Preparar factura
              </Button>
            </div>
          ) : null}
          {service.invoices.length ? (
            <ul className="divide-border border-border divide-y border-t">
              {service.invoices.map((row) => (
                <li
                  key={row.id}
                  className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-2 py-2.5"
                >
                  <Button
                    size="sm"
                    variant={row.id === invoice?.id ? 'secondary' : 'ghost'}
                    className="min-w-0 justify-start"
                    onPress={() => onDocument(row.id)}
                  >
                    <FileText size={15} aria-hidden="true" /> {invoiceLabels[row.kind]}
                  </Button>
                  <span className="text-sm font-semibold tabular-nums">{money(row.cents)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </CardContent>
      </Card>
      {invoice ? <Document service={service} invoice={invoice} /> : null}
      <FormDialog
        open={dialog}
        onOpenChange={setDialog}
        title="Preparar factura"
        cancelLabel="Cancelar"
        submitLabel="Generar documento"
        isPending={pending}
        pendingLabel="Generando…"
        onSubmit={() => {
          const nextId = service.reference + '-F' + (service.invoices.length + 1)
          void run({ kind: 'invoice', invoiceKind: kind }).then((saved) => {
            if (!saved) return
            setDialog(false)
            onDocument(nextId)
          })
        }}
      >
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">Modalidad</legend>
          {options.map((option) => (
            <label
              key={option.kind}
              className="border-border flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md border px-3 text-sm"
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="invoice-mode"
                  value={option.kind}
                  checked={kind === option.kind}
                  onChange={() => setKind(option.kind)}
                  className="accent-primary"
                />
                {invoiceLabels[option.kind]}
              </span>
              <span className="font-semibold tabular-nums">{money(option.cents)}</span>
            </label>
          ))}
        </fieldset>
        {current ? (
          <p className="text-muted-foreground text-xs">
            Importe del documento: {money(current.cents)}.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-[#8e2533]">
            {error}
          </p>
        ) : null}
      </FormDialog>
    </>
  )
}

export function BillingPage({
  refId,
  doc,
  query,
  date,
  onSearch,
  onDocument,
  detail = false,
}: {
  refId?: string
  doc?: string
  query?: string
  date?: string
  onSearch: (next: { ref?: string; q?: string; fecha?: string }) => void
  onDocument: (id: string) => void
  detail?: boolean
}) {
  const { workspace } = useWorkspace()
  const ready = workspace.services.filter((s) => {
    if (s.stage !== 'published') return false
    if (date && s.trip.date !== date) return false
    const q = query?.trim().toLowerCase()
    return (
      !q ||
      [s.customer, s.reference, s.trip.origin, s.trip.destination, ...s.invoices.map((i) => i.id)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  })
  const selected = ready.find((s) => s.reference === refId)
  const dates = [
    ...new Set(workspace.services.filter((s) => s.stage === 'published').map((s) => s.trip.date)),
  ].sort()
  if (detail) {
    const service = workspace.services.find((s) => s.reference === refId && s.stage === 'published')
    return (
      <WorkspacePage
        title="Facturación"
        detail
        actions={
          <Link
            to="/facturacion"
            search={{ q: query, fecha: date }}
            className="text-primary text-sm font-semibold"
          >
            ← Volver a facturación
          </Link>
        }
      >
        {service ? (
          <Review
            key={service.reference}
            service={service}
            selectedInvoice={doc}
            onDocument={onDocument}
          />
        ) : (
          <EmptyBlock title="No se encontró el servicio publicado" />
        )}
      </WorkspacePage>
    )
  }
  return (
    <WorkspacePage title="Facturación">
      <div className="no-print flex flex-wrap items-end gap-2">
        <SelectField
          label="Fecha del servicio"
          className="w-full sm:w-44"
          items={[
            { id: '', label: 'Todas las fechas' },
            ...dates.map((day) => ({ id: day, label: shortDate(day) })),
          ]}
          getItemKey={(item) => item.id}
          getItemLabel={(item) => item.label}
          value={date ?? ''}
          onChange={(value) =>
            onSearch({
              fecha: typeof value === 'string' ? value || undefined : undefined,
              ref: undefined,
            })
          }
        />
        <SearchField
          aria-label="Buscar en facturación"
          placeholder="Factura o cliente"
          className="w-full min-w-0 sm:w-56"
          value={query ?? ''}
          onChange={(q) => onSearch({ q: q || undefined, ref: undefined })}
        />
      </div>
      <div className="grid items-start gap-4">
        <InvoiceTable services={ready} />
        <Card
          variant="flat"
          className="no-print border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
        >
          <CardContent className="p-0">
            <h2 className="border-border text-muted-foreground border-b px-4 py-2.5 text-xs font-semibold">
              Servicios publicados · {ready.length}
            </h2>
            <div
              aria-hidden="true"
              className="billing-grid border-border bg-muted/40 text-muted-foreground hidden items-center gap-3 border-b px-3 py-1.5 text-[11px] font-semibold min-[1040px]:grid"
            >
              <span>Servicio</span>
              <span>Trayecto</span>
              <span>Estado</span>
              <span className="text-right">Total</span>
              <span />
            </div>
            {ready.length ? (
              <ul className="divide-border divide-y" aria-label="Servicios publicados">
                {ready.map((s) => (
                  <li key={s.reference}>
                    <Link
                      to="/facturacion/$ref"
                      params={{ ref: s.reference }}
                      search={{ ref: s.reference, doc, q: query, fecha: date }}
                      data-selected={s === selected}
                      aria-current={s === selected ? 'true' : undefined}
                      className="billing-grid list-link hover:bg-muted/50 grid min-h-11 min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-1.5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-bold">{s.customer}</span>
                        <span className="text-muted-foreground mt-1 block text-xs">
                          {s.reference} · {shortDate(s.trip.date)}
                        </span>
                      </span>
                      <span className="text-muted-foreground hidden min-w-0 truncate text-xs min-[1040px]:block">
                        <RouteLabel trip={s.trip} />
                      </span>
                      <span className="text-muted-foreground hidden text-xs min-[1040px]:block">
                        {invoiceOptions(s).length ? 'Por facturar' : 'Facturado'}
                      </span>
                      <span className="text-right text-xs font-semibold tabular-nums">
                        {money(s.quoteCents ?? 0)}
                      </span>
                      <ArrowRight
                        size={14}
                        aria-hidden="true"
                        className="text-muted-foreground hidden min-[1040px]:block"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground p-4 text-sm">Aún no hay servicios publicados.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </WorkspacePage>
  )
}

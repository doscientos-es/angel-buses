import { Badge, Button, Card, CardContent, FormDialog } from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowDownToLine, ArrowLeft, FileText, Printer } from 'lucide-react'
import { useState } from 'react'

import { useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import type { BillingSearch } from '../domain/billing-list'
import { invoiceRows } from '../domain/invoice-export'
import {
  invoiceLabels,
  invoiceOptions,
  money,
  shortDate,
  type DemoInvoice,
  type InvoiceKind,
  type Service,
} from '../domain/operations'
import { BillingList } from './billing-list'
import { downloadInvoiceCsv } from './invoice-csv'
import { EmptyBlock, RouteLabel, WorkspacePage } from './operation-primitives'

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
            downloadInvoiceCsv(
              invoiceRows([{ ...service, invoices: [invoice] }]),
              invoice.id + '.csv',
            )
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

type BillingPageProps =
  | { search: BillingSearch; onSearch: (next: BillingSearch) => void; detail?: false }
  | { search: BillingSearch; refId: string; onDocument: (id: string) => void; detail: true }

export function BillingPage(props: BillingPageProps) {
  const { workspace } = useWorkspace()
  if (!props.detail) {
    return (
      <WorkspacePage title="Facturación">
        <BillingList services={workspace.services} search={props.search} update={props.onSearch} />
      </WorkspacePage>
    )
  }
  const { refId, search, onDocument } = props
  const service = workspace.services.find((s) => s.reference === refId && s.stage === 'published')
  return (
    <WorkspacePage
      title="Facturación"
      detail
      actions={
        <Link
          to="/facturacion"
          search={{ ...search, ref: undefined, doc: undefined }}
          className="text-primary inline-flex min-h-9 items-center gap-1.5 rounded-sm text-sm font-semibold"
        >
          <ArrowLeft size={15} aria-hidden="true" /> Volver a facturación
        </Link>
      }
    >
      {service ? (
        <Review
          key={service.reference}
          service={service}
          selectedInvoice={search.doc}
          onDocument={onDocument}
        />
      ) : (
        <EmptyBlock title="No se encontró el servicio publicado" />
      )}
    </WorkspacePage>
  )
}

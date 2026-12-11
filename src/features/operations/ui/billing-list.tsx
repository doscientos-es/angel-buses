import {
  Badge,
  Card,
  CardContent,
  IconButton,
  Pagination,
  SearchField,
  SelectField,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@doscientos/ui'
import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowDownToLine, ArrowRight, ArrowUp, ArrowUpDown, X } from 'lucide-react'
import type { ReactNode } from 'react'

import {
  billingPageSlice,
  billingStatus,
  changeBillingSort,
  defaultInvoiceSort,
  defaultServiceSort,
  selectBillingResults,
  type BillingSearch,
  type InvoiceKey,
  type ServiceKey,
} from '../domain/billing-list'
import type { InvoiceRow } from '../domain/invoice-export'
import { invoiceLabels, money, shortDate, type Service } from '../domain/operations'
import { downloadInvoiceCsv } from './invoice-csv'
import { RouteLabel } from './operation-primitives'

type UpdateSearch = (next: BillingSearch) => void

function SortHeader<K extends string>({
  name,
  sortKey,
  order,
  onSort,
  className = '',
}: {
  name: string
  sortKey: K
  order: string
  onSort: (key: K) => void
  className?: string
}) {
  const state =
    order === `${sortKey}:asc`
      ? 'ascending'
      : order === `${sortKey}:desc`
        ? 'descending'
        : undefined
  const Indicator =
    state === 'ascending' ? ArrowUp : state === 'descending' ? ArrowDown : ArrowUpDown
  return (
    <th scope="col" aria-sort={state} className={'px-3 ' + className}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="focus-visible:ring-ring inline-flex min-h-9 items-center gap-1 rounded-sm font-semibold whitespace-nowrap focus-visible:ring-2 focus-visible:outline-none"
      >
        {name}
        <Indicator size={12} aria-hidden="true" className={state ? 'text-primary' : 'opacity-55'} />
      </button>
    </th>
  )
}

function TableFrame({
  children,
  summary,
  actions,
  pagination,
}: {
  children: ReactNode
  summary: ReactNode
  actions?: ReactNode
  pagination: ReactNode
}) {
  return (
    <Card
      variant="flat"
      className="no-print border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
    >
      <CardContent className="p-0">
        <div className="border-border flex min-h-11 items-center justify-between gap-2 border-b px-3 text-xs sm:px-4">
          {summary}
          {actions}
        </div>
        {children}
        {pagination}
      </CardContent>
    </Card>
  )
}

function PageFooter({
  slice,
  onPageChange,
  label,
}: {
  slice: ReturnType<typeof billingPageSlice>
  onPageChange: (page: number) => void
  label: string
}) {
  if (slice.pageCount < 2) return null
  return (
    <div className="border-border border-t px-3 py-2 sm:px-4">
      <Pagination
        page={slice.page}
        pageCount={slice.pageCount}
        onPageChange={onPageChange}
        ariaLabel={label}
        summary={`${slice.first}–${slice.last} de ${slice.count}`}
        siblingCount={0}
      />
    </div>
  )
}

const invoiceColumns: { key: InvoiceKey; label: string; className?: string }[] = [
  { key: 'id', label: 'Factura' },
  { key: 'kind', label: 'Tipo', className: 'hidden min-[640px]:table-cell' },
  { key: 'customer', label: 'Cliente' },
  { key: 'reference', label: 'Servicio', className: 'hidden min-[1080px]:table-cell' },
  { key: 'serviceDate', label: 'Fecha', className: 'hidden min-[820px]:table-cell' },
  { key: 'route', label: 'Trayecto', className: 'hidden min-[1080px]:table-cell' },
  { key: 'cents', label: 'Importe', className: 'text-right' },
]

function InvoiceTable({
  rows,
  search,
  update,
}: {
  rows: InvoiceRow[]
  search: BillingSearch
  update: UpdateSearch
}) {
  const slice = billingPageSlice(rows, search.paginaFacturas)
  const order = search.ordenFacturas ?? defaultInvoiceSort
  const total = rows.reduce((sum, row) => sum + row.cents, 0)
  return (
    <TableFrame
      summary={
        <p className="text-muted-foreground">
          <strong className="text-foreground font-semibold tabular-nums">{money(total)}</strong> en{' '}
          {rows.length} {rows.length === 1 ? 'factura' : 'facturas'}
        </p>
      }
      actions={
        <IconButton
          label="Exportar las facturas filtradas a CSV"
          variant="ghost"
          size="sm"
          isDisabled={!rows.length}
          onPress={() => downloadInvoiceCsv(rows, 'facturas-torres-bus.csv')}
        >
          <ArrowDownToLine size={16} aria-hidden="true" />
        </IconButton>
      }
      pagination={
        <PageFooter
          slice={slice}
          label="Páginas de facturas"
          onPageChange={(page) => update({ paginaFacturas: page })}
        />
      }
    >
      {rows.length ? (
        <table className="w-full table-fixed text-left text-xs">
          <caption className="sr-only">Facturas generadas</caption>
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              {invoiceColumns.map(({ key, label, className }) => (
                <SortHeader
                  key={key}
                  name={label}
                  sortKey={key}
                  order={order}
                  className={className}
                  onSort={(key) =>
                    update({
                      ordenFacturas: changeBillingSort(order, key),
                      paginaFacturas: undefined,
                    })
                  }
                />
              ))}
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {slice.rows.map((row) => (
              <tr key={row.id} className="hover:bg-muted/50 relative cursor-pointer">
                <td className="px-3 py-1.5">
                  <Link
                    to="/facturacion/$ref"
                    params={{ ref: row.reference }}
                    search={{ ...search, ref: undefined, doc: row.id, tab: 'facturas' }}
                    className="focus-visible:ring-ring text-primary inline-flex min-h-9 items-center rounded-sm font-semibold break-all tabular-nums before:absolute before:inset-0 before:content-[''] focus-visible:ring-2 focus-visible:outline-none"
                  >
                    {row.id}
                  </Link>
                  <span className="text-muted-foreground block pb-1 min-[640px]:hidden">
                    {row.kind}
                  </span>
                </td>
                <td className="hidden px-3 py-2 min-[640px]:table-cell">{row.kind}</td>
                <td className="px-3 py-2 break-words">
                  {row.customer}
                  <span className="text-muted-foreground mt-1 block min-[820px]:hidden">
                    {shortDate(row.serviceDate)}
                  </span>
                </td>
                <td className="hidden px-3 py-2 tabular-nums min-[1080px]:table-cell">
                  {row.reference}
                </td>
                <td className="hidden px-3 py-2 tabular-nums min-[820px]:table-cell">
                  {shortDate(row.serviceDate)}
                </td>
                <td className="text-muted-foreground hidden px-3 py-2 break-words min-[1080px]:table-cell">
                  {row.route}
                </td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {money(row.cents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-muted-foreground p-4 text-sm">No hay facturas que coincidan.</p>
      )}
    </TableFrame>
  )
}

const serviceColumns: { key: ServiceKey; label: string; className?: string }[] = [
  { key: 'service', label: 'Servicio', className: 'w-[55%] min-[820px]:w-[34%]' },
  {
    key: 'route',
    label: 'Trayecto',
    className: 'hidden min-[820px]:table-cell min-[820px]:w-[31%]',
  },
  { key: 'status', label: 'Estado' },
  { key: 'total', label: 'Total', className: 'text-right' },
]

function ServiceTable({
  rows,
  search,
  update,
}: {
  rows: Service[]
  search: BillingSearch
  update: UpdateSearch
}) {
  const slice = billingPageSlice(rows, search.paginaServicios)
  const order = search.ordenServicios ?? defaultServiceSort
  const pending = rows.filter((service) => billingStatus(service) === 'pending').length
  return (
    <TableFrame
      summary={
        <p className="text-muted-foreground">
          {rows.length} {rows.length === 1 ? 'servicio' : 'servicios'} ·{' '}
          <strong className="text-foreground font-semibold tabular-nums">
            {pending} por facturar
          </strong>
        </p>
      }
      pagination={
        <PageFooter
          slice={slice}
          label="Páginas de servicios"
          onPageChange={(page) => update({ paginaServicios: page })}
        />
      }
    >
      {rows.length ? (
        <table className="w-full table-fixed text-left text-xs">
          <caption className="sr-only">Servicios publicados</caption>
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              {serviceColumns.map(({ key, label, className }) => (
                <SortHeader
                  key={key}
                  name={label}
                  sortKey={key}
                  order={order}
                  className={className}
                  onSort={(key) =>
                    update({
                      ordenServicios: changeBillingSort(order, key),
                      paginaServicios: undefined,
                    })
                  }
                />
              ))}
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {slice.rows.map((service) => {
              const pending = billingStatus(service) === 'pending'
              return (
                <tr key={service.reference} className="hover:bg-muted/50 relative cursor-pointer">
                  <td className="px-3 py-1.5">
                    <Link
                      to="/facturacion/$ref"
                      params={{ ref: service.reference }}
                      search={{ ...search, ref: undefined, doc: undefined, tab: 'servicios' }}
                      className="focus-visible:ring-ring hover:text-primary inline-grid min-h-9 content-center gap-0.5 rounded-sm break-words before:absolute before:inset-0 before:content-[''] focus-visible:ring-2 focus-visible:outline-none"
                      aria-current={search.ref === service.reference ? 'true' : undefined}
                    >
                      <strong className="text-[13px] font-semibold">{service.customer}</strong>
                      <span className="text-muted-foreground">
                        {service.reference} · {shortDate(service.trip.date)}
                      </span>
                    </Link>
                  </td>
                  <td className="text-muted-foreground hidden px-3 py-2 break-words min-[820px]:table-cell">
                    <RouteLabel trip={service.trip} />
                  </td>
                  <td className="px-2 py-2">
                    <Badge
                      variant={pending ? 'outline' : 'success'}
                      className="px-1 text-[10px] whitespace-normal sm:px-2 sm:text-xs"
                    >
                      {pending ? 'Por facturar' : 'Facturado'}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      {money(service.quoteCents ?? 0)}
                      <ArrowRight
                        size={13}
                        aria-hidden="true"
                        className="text-muted-foreground hidden min-[820px]:inline"
                      />
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : (
        <p className="text-muted-foreground p-4 text-sm">No hay servicios que coincidan.</p>
      )}
    </TableFrame>
  )
}

const kindItems = [
  { id: '', label: 'Todos los tipos' },
  ...Object.entries(invoiceLabels).map(([id, label]) => ({ id, label })),
]
const statusItems = [
  { id: '', label: 'Todos los estados' },
  { id: 'pending', label: 'Por facturar' },
  { id: 'invoiced', label: 'Facturado' },
]

function BillingFilters({
  dates,
  search,
  update,
}: {
  dates: string[]
  search: BillingSearch
  update: UpdateSearch
}) {
  const tab = search.tab ?? (search.ref ? 'servicios' : 'facturas')
  const invoices = tab === 'facturas'
  const filtered = Boolean(search.q || search.fecha || (invoices ? search.tipo : search.estado))
  const resetPages = { ref: undefined, paginaFacturas: undefined, paginaServicios: undefined }
  return (
    <div className="no-print flex flex-wrap items-end gap-2">
      <SearchField
        aria-label="Buscar en facturación"
        placeholder={invoices ? 'Factura, cliente o trayecto' : 'Servicio, cliente o trayecto'}
        className="w-full min-w-0 sm:w-56"
        value={search.q ?? ''}
        onChange={(q) => update({ ...resetPages, q: q || undefined })}
      />
      <SelectField
        label="Fecha del servicio"
        className="min-w-0 flex-1 sm:w-40 sm:flex-none"
        items={[
          { id: '', label: 'Todas las fechas' },
          ...dates.map((day) => ({ id: day, label: shortDate(day) })),
        ]}
        getItemKey={(item) => item.id}
        getItemLabel={(item) => item.label}
        value={search.fecha ?? ''}
        onChange={(value) =>
          update({
            ...resetPages,
            fecha: typeof value === 'string' ? value || undefined : undefined,
          })
        }
      />
      <SelectField
        key={tab}
        label={invoices ? 'Tipo de factura' : 'Estado de facturación'}
        className="min-w-0 flex-1 sm:w-44 sm:flex-none"
        items={invoices ? kindItems : statusItems}
        getItemKey={(item) => item.id}
        getItemLabel={(item) => item.label}
        value={(invoices ? search.tipo : search.estado) ?? ''}
        onChange={(id) => {
          if (invoices) {
            const tipo = id === 'single' || id === 'deposit' || id === 'balance' ? id : undefined
            update({ tipo, paginaFacturas: undefined })
          } else {
            const estado = id === 'pending' || id === 'invoiced' ? id : undefined
            update({ estado, paginaServicios: undefined })
          }
        }}
      />
      {filtered ? (
        <IconButton
          label="Limpiar filtros"
          variant="ghost"
          size="sm"
          className="size-9"
          onPress={() =>
            update({
              ...resetPages,
              q: undefined,
              fecha: undefined,
              ...(invoices ? { tipo: undefined } : { estado: undefined }),
            })
          }
        >
          <X size={15} aria-hidden="true" />
        </IconButton>
      ) : null}
    </div>
  )
}

export function BillingList({
  services,
  search,
  update,
}: {
  services: Service[]
  search: BillingSearch
  update: UpdateSearch
}) {
  const { dates, invoices, services: published } = selectBillingResults(services, search)
  const tab = search.tab ?? (search.ref ? 'servicios' : 'facturas')
  return (
    <Tabs
      selectedKey={tab}
      onSelectionChange={(key) => {
        if (key === 'facturas' || key === 'servicios') update({ tab: key })
      }}
      className="min-w-0 gap-3"
    >
      <TabsList aria-label="Facturación" className="no-print w-fit">
        <TabsTrigger id="facturas">
          Facturas{' '}
          <span className="text-muted-foreground ml-1 text-xs tabular-nums">{invoices.length}</span>
        </TabsTrigger>
        <TabsTrigger id="servicios">
          Servicios{' '}
          <span className="text-muted-foreground ml-1 text-xs tabular-nums">
            {published.length}
          </span>
        </TabsTrigger>
      </TabsList>
      <BillingFilters dates={dates} search={search} update={update} />
      <TabsContent id="facturas" className="min-w-0 p-0">
        <InvoiceTable rows={invoices} search={search} update={update} />
      </TabsContent>
      <TabsContent id="servicios" className="min-w-0 p-0">
        <ServiceTable rows={published} search={search} update={update} />
      </TabsContent>
    </Tabs>
  )
}

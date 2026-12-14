import { Button, FilterBar, IconButton, SearchField, SelectField, TextField } from '@doscientos/ui'
import { SlidersHorizontal, X } from 'lucide-react'
import { useId, useState } from 'react'

import {
  billingDateRange,
  billingFilterPatch,
  billingStatusLabels,
  clearBillingFilters,
  type BillingSearch,
  type BillingTab,
} from '../domain/billing-list'
import { invoiceLabels } from '../domain/operations'

const dateFormatter = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' })
const dateLabel = (date: string) => dateFormatter.format(new Date(date + 'T12:00:00Z'))

const kinds = [
  { id: '', label: 'Todos' },
  ...Object.entries(invoiceLabels).map(([id, label]) => ({ id, label })),
]
const statuses = [
  { id: '', label: 'Todos' },
  ...Object.entries(billingStatusLabels).map(([id, label]) => ({ id, label })),
]
const keyOf = (item: { id: string }) => item.id
const labelOf = (item: { label: string }) => item.label

export function BillingFilters({
  customers,
  search,
  tab,
  update,
}: {
  customers: string[]
  search: BillingSearch
  tab: BillingTab
  update: (next: BillingSearch) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const filterId = useId()
  const invoices = tab === 'facturas'
  const { start, end } = billingDateRange(search)
  const active =
    Number(Boolean(search.cliente)) +
    Number(Boolean(start || end)) +
    Number(Boolean(invoices ? search.tipo : search.estado))
  const filtered = Boolean(search.q || active)
  const selectedCustomers =
    search.cliente && !customers.includes(search.cliente)
      ? [search.cliente, ...customers]
      : customers
  const period =
    start && start === end
      ? dateLabel(start)
      : [start ? 'Desde ' + dateLabel(start) : '', end ? 'Hasta ' + dateLabel(end) : '']
          .filter(Boolean)
          .join(' · ')

  return (
    <FilterBar className="no-print block min-w-0">
      <div className="flex min-w-0 items-center gap-2">
        <SearchField
          aria-label="Buscar en facturación"
          placeholder={invoices ? 'Factura, cliente o trayecto' : 'Servicio, cliente o trayecto'}
          className="min-w-0 flex-1 sm:max-w-80"
          value={search.q ?? ''}
          onChange={(q) => update(billingFilterPatch({ q: q || undefined }))}
        />
        <Button
          type="button"
          size="sm"
          variant={active ? 'secondary' : 'outline'}
          aria-expanded={expanded}
          aria-controls={filterId}
          onPress={() => setExpanded(!expanded)}
          className="min-h-11 shrink-0 sm:min-h-9"
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          Filtros{active ? ' (' + active + ')' : ''}
        </Button>
        {filtered ? (
          <IconButton
            label="Limpiar filtros"
            variant="ghost"
            size="sm"
            className="size-11 shrink-0 sm:size-9"
            onPress={() => update(clearBillingFilters(tab))}
          >
            <X size={15} aria-hidden="true" />
          </IconButton>
        ) : null}
      </div>
      {!expanded && active > 0 ? (
        <p className="text-muted-foreground mt-2 text-xs break-words">
          {[
            search.cliente,
            period,
            invoices
              ? search.tipo
                ? invoiceLabels[search.tipo]
                : ''
              : statuses.find((item) => item.id === search.estado)?.label,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      ) : null}
      <div id={filterId} hidden={!expanded}>
        <div className="mt-2 grid min-w-0 grid-cols-2 gap-2 xl:grid-cols-4">
          <SelectField
            label="Cliente"
            className="min-w-0"
            items={[
              { id: '', label: 'Todos' },
              ...selectedCustomers.map((name) => ({ id: name, label: name })),
            ]}
            getItemKey={keyOf}
            getItemLabel={labelOf}
            value={search.cliente ?? ''}
            onChange={(value) =>
              update(
                billingFilterPatch({
                  cliente: typeof value === 'string' ? value || undefined : undefined,
                }),
              )
            }
          />
          <SelectField
            key={tab}
            label={invoices ? 'Tipo de factura' : 'Estado'}
            className="min-w-0"
            items={invoices ? kinds : statuses}
            getItemKey={keyOf}
            getItemLabel={labelOf}
            value={(invoices ? search.tipo : search.estado) ?? ''}
            onChange={(value) => {
              if (invoices) {
                const tipo =
                  value === 'single' || value === 'deposit' || value === 'balance'
                    ? value
                    : undefined
                update(billingFilterPatch({ tipo }))
              } else {
                const estado =
                  value === 'pending' || value === 'advance' || value === 'invoiced'
                    ? value
                    : undefined
                update(billingFilterPatch({ estado }))
              }
            }}
          />
          <TextField
            label="Servicio desde"
            type="date"
            className="col-span-2 min-w-0 min-[360px]:col-span-1"
            inputClassName="min-w-0"
            value={start ?? ''}
            onChange={(value) =>
              update(
                billingFilterPatch({
                  fecha: undefined,
                  desde: value || undefined,
                  hasta: value && end && value > end ? undefined : end,
                }),
              )
            }
          />
          <TextField
            label="Servicio hasta"
            type="date"
            className="col-span-2 min-w-0 min-[360px]:col-span-1"
            inputClassName="min-w-0"
            value={end ?? ''}
            onChange={(value) =>
              update(
                billingFilterPatch({
                  fecha: undefined,
                  desde: value && start && value < start ? undefined : start,
                  hasta: value || undefined,
                }),
              )
            }
          />
        </div>
      </div>
    </FilterBar>
  )
}

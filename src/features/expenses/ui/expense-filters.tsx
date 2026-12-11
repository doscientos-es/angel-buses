import {
  ActiveFilters,
  Button,
  FilterBar,
  FilterChip,
  FilterGroup,
  Popover,
  SearchField,
  SelectField,
  TextField,
} from '@doscientos/ui'
import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'

import { useResources } from '@/features/operations'

import {
  expenseSortOptions,
  type ExpenseView,
  type ExpenseViewChange,
} from '../domain/expense-view'
import {
  categories,
  categoryLabels,
  statusLabels,
  type ExpenseFilters,
  type ExpenseStatus,
} from '../domain/expenses'

type Option = { id: string; label: string }
const all: Option = { id: '', label: 'Todos' }

function FilterSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Option[]
  value?: string
  onChange: (value: string | undefined) => void
}) {
  return (
    <SelectField
      label={label}
      items={[all, ...options]}
      getItemKey={(o) => o.id}
      getItemLabel={(o) => o.label}
      value={value ?? ''}
      onChange={(next) => onChange(typeof next === 'string' && next ? next : undefined)}
    />
  )
}
const dateLabel = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
})
function formatDay(value: string) {
  const d = new Date(value + 'T12:00:00Z')
  return Number.isNaN(d.getTime()) ? value : dateLabel.format(d)
}

export function ExpenseFilterBar({
  filters,
  serviceRefs,
  onChange,
  driverView = false,
}: {
  filters: ExpenseView
  serviceRefs: string[]
  onChange: ExpenseViewChange
  driverView?: boolean
}) {
  const { drivers, vehicles } = useResources()
  const [open, setOpen] = useState(false)
  const set = <K extends keyof ExpenseFilters>(key: K, value: ExpenseFilters[K]) =>
    onChange({ [key]: value, pagina: undefined })
  const clear = () =>
    onChange({
      driverId: undefined,
      vehicleId: undefined,
      serviceRef: undefined,
      category: undefined,
      status: undefined,
      from: undefined,
      to: undefined,
      pagina: undefined,
    })
  const chips: { key: Exclude<keyof ExpenseFilters, 'q'>; label: string; value?: string }[] = [
    {
      key: 'driverId',
      label: 'Conductor',
      value: drivers.find((c) => c.id === filters.driverId)?.name ?? filters.driverId,
    },
    {
      key: 'vehicleId',
      label: 'Vehículo',
      value: vehicles.find((v) => v.id === filters.vehicleId)?.name ?? filters.vehicleId,
    },
    { key: 'serviceRef', label: 'Servicio', value: filters.serviceRef },
    {
      key: 'category',
      label: 'Categoría',
      value: filters.category ? categoryLabels[filters.category] : undefined,
    },
    {
      key: 'status',
      label: 'Estado',
      value: filters.status ? statusLabels[filters.status] : undefined,
    },
    { key: 'from', label: 'Desde', value: filters.from ? formatDay(filters.from) : undefined },
    { key: 'to', label: 'Hasta', value: filters.to ? formatDay(filters.to) : undefined },
  ].filter(
    (chip) => !!chip.value && (!driverView || !['driverId', 'vehicleId'].includes(chip.key)),
  ) as {
    key: Exclude<keyof ExpenseFilters, 'q'>
    label: string
    value?: string
  }[]

  return (
    <FilterBar className="grid min-w-0 grid-cols-1 gap-2">
      {/* Móvil: buscador a todo el ancho y debajo «Filtros» junto al orden. */}
      <FilterGroup className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-end gap-2 sm:flex sm:w-auto sm:flex-wrap">
        <SearchField
          aria-label="Buscar gastos"
          placeholder={driverView ? 'Descripción o servicio' : 'Gasto o conductor'}
          className="col-span-2 w-full min-w-0 sm:w-56"
          value={filters.q ?? ''}
          onChange={(q) => set('q', q || undefined)}
        />
        <Popover
          open={open}
          onOpenChange={setOpen}
          placement="bottom end"
          title="Filtrar gastos"
          className="w-[min(24rem,calc(100vw-1.5rem))]"
          trigger={
            <Button size="sm" variant="outline" className="h-9 shrink-0">
              <SlidersHorizontal size={15} aria-hidden="true" /> Filtros
              {chips.length ? ' (' + chips.length + ')' : ''}
            </Button>
          }
        >
          <div className="grid grid-cols-2 gap-2">
            {!driverView ? (
              <>
                <FilterSelect
                  label="Conductor"
                  options={drivers.map((c) => ({ id: c.id, label: c.name }))}
                  value={filters.driverId}
                  onChange={(v) => set('driverId', v)}
                />
                <FilterSelect
                  label="Vehículo"
                  options={vehicles.map((v) => ({ id: v.id, label: v.name }))}
                  value={filters.vehicleId}
                  onChange={(v) => set('vehicleId', v)}
                />
              </>
            ) : null}
            <FilterSelect
              label="Servicio"
              options={serviceRefs.map((id) => ({ id, label: id }))}
              value={filters.serviceRef}
              onChange={(v) => set('serviceRef', v)}
            />
            <FilterSelect
              label="Categoría"
              options={categories.map((id) => ({ id, label: categoryLabels[id] }))}
              value={filters.category}
              onChange={(v) => set('category', v as ExpenseFilters['category'])}
            />
            <FilterSelect
              label="Estado"
              options={(Object.keys(statusLabels) as ExpenseStatus[]).map((id) => ({
                id,
                label: statusLabels[id],
              }))}
              value={filters.status}
              onChange={(v) => set('status', v as ExpenseStatus | undefined)}
            />
            <div className="col-span-2 grid grid-cols-2 gap-2">
              <TextField
                label="Desde"
                type="date"
                value={filters.from ?? ''}
                onChange={(v) => set('from', v || undefined)}
              />
              <TextField
                label="Hasta"
                type="date"
                value={filters.to ?? ''}
                onChange={(v) => set('to', v || undefined)}
              />
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="outline" onPress={() => setOpen(false)}>
              Cerrar filtros
            </Button>
          </div>
        </Popover>
        <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
          <SelectField
            aria-label="Ordenar gastos"
            items={expenseSortOptions}
            getItemKey={(option) => option.id}
            getItemLabel={(option) => option.label}
            value={filters.orden ?? 'fecha-desc'}
            className="w-full min-w-0 sm:w-40"
            onChange={(value) => {
              const order = expenseSortOptions.find((option) => option.id === value)
              if (order)
                onChange({
                  orden: order.id === 'fecha-desc' ? undefined : order.id,
                  pagina: undefined,
                })
            }}
          />
        </div>
      </FilterGroup>
      {chips.length ? (
        <ActiveFilters className="flex flex-wrap gap-1">
          {chips.map(({ key, label, value }) => (
            <FilterChip
              key={key}
              aria-label={'Quitar filtro ' + label + ': ' + value}
              onRemove={() => set(key, undefined)}
            >
              {label}: {value}
            </FilterChip>
          ))}
          <Button size="sm" variant="ghost" onPress={clear}>
            Limpiar filtros
          </Button>
        </ActiveFilters>
      ) : null}
    </FilterBar>
  )
}

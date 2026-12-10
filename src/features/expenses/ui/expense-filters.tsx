import { Button, SearchField, SelectField, TextField } from '@doscientos/ui'
import { FilterX } from 'lucide-react'

import { useResources } from '@/features/operations'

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

export function ExpenseFilterBar({
  filters,
  serviceRefs,
  onChange,
}: {
  filters: ExpenseFilters
  serviceRefs: string[]
  onChange: (next: ExpenseFilters) => void
}) {
  const { drivers: crew, vehicles: vehicleFleet } = useResources()
  const set = <K extends keyof ExpenseFilters>(key: K, value: ExpenseFilters[K]) =>
    onChange({ ...filters, [key]: value })
  const active = Object.values(filters).some(Boolean)
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SearchField
          aria-label="Buscar gastos"
          placeholder="Descripción o servicio"
          className="w-full min-w-0 sm:w-72"
          value={filters.q ?? ''}
          onChange={(q) => set('q', q || undefined)}
        />
        {active ? (
          <Button size="sm" variant="ghost" onPress={() => onChange({})}>
            <FilterX size={15} aria-hidden="true" /> Limpiar filtros
          </Button>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <FilterSelect
          label="Conductor"
          options={crew.map((c) => ({ id: c.id, label: c.name }))}
          value={filters.driverId}
          onChange={(v) => set('driverId', v)}
        />
        <FilterSelect
          label="Servicio"
          options={serviceRefs.map((id) => ({ id, label: id }))}
          value={filters.serviceRef}
          onChange={(v) => set('serviceRef', v)}
        />
        <FilterSelect
          label="Vehículo"
          options={vehicleFleet.map((v) => ({ id: v.id, label: v.name }))}
          value={filters.vehicleId}
          onChange={(v) => set('vehicleId', v)}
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
  )
}

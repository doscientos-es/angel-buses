import { Button, Pagination, SelectField } from '@doscientos/ui'
import { ArrowDown, ArrowDownUp, ArrowUp } from 'lucide-react'

import type { ListPage, ListState } from '../domain/list-query'

export function nextOrder<K extends string>(state: ListState<K>, id: K) {
  const dir = state.orden === id && state.dir !== 'desc' ? 'desc' : 'asc'
  return { orden: id, dir, pagina: undefined } as const
}

export function SortControl<K extends string>({
  id,
  state,
  label,
  onOrder,
  align = 'start',
}: {
  id: K
  state: ListState<K>
  label: string
  onOrder: (id: K) => void
  align?: 'start' | 'end'
}) {
  const active = state.orden === id
  const Icon = active ? (state.dir === 'desc' ? ArrowDown : ArrowUp) : ArrowDownUp
  const next = active && state.dir !== 'desc' ? 'descendente' : 'ascendente'
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={'Ordenar por ' + label.toLocaleLowerCase('es') + ' en orden ' + next}
      aria-pressed={active}
      onPress={() => onOrder(id)}
      className={
        'hover:text-foreground focus-visible:ring-ring flex !min-h-8 w-fit !min-w-0 items-center !gap-1 rounded !px-1 !text-xs focus-visible:ring-2 ' +
        (align === 'end' ? 'justify-self-end' : '')
      }
    >
      {label} <Icon size={12} aria-hidden="true" />
    </Button>
  )
}
export function SortField<K extends string>({
  state,
  options,
  defaultLabel,
  onChange,
  className,
}: {
  state: ListState<K>
  options: ReadonlyArray<{ id: K; label: string }>
  defaultLabel: string
  onChange: (next: ListState<K>) => void
  className?: string
}) {
  const items = options.flatMap(({ id, label }) => [
    { value: id + ':asc', order: id, direction: 'asc' as const, label: label + ' ↑' },
    { value: id + ':desc', order: id, direction: 'desc' as const, label: label + ' ↓' },
  ])
  return (
    <SelectField
      label="Orden"
      className={className}
      items={[
        { value: 'default', order: undefined, direction: undefined, label: defaultLabel },
        ...items,
      ]}
      getItemKey={(item) => item.value}
      getItemLabel={(item) => item.label}
      value={state.orden ? state.orden + ':' + (state.dir ?? 'asc') : 'default'}
      onChange={(value) => {
        const item = items.find((option) => option.value === value)
        onChange({ orden: item?.order, dir: item?.direction, pagina: undefined })
      }}
    />
  )
}

export function ListPagination({
  page,
  pages,
  total,
  first,
  last,
  onPage,
}: ListPage & {
  onPage: (page: number | undefined) => void
}) {
  return (
    <Pagination
      page={page}
      pageCount={pages}
      onPageChange={(next) => onPage(next === 1 ? undefined : next)}
      className="border-border min-h-12 gap-2 border-t px-3 py-1"
      summary={
        <span className="text-xs tabular-nums" aria-live="polite">
          {first}–{last} de {total}
          <span className="sr-only">
            {' '}
            · Página {page} de {pages}
          </span>
        </span>
      }
    />
  )
}

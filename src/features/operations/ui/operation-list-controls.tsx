import { Button, SelectField } from '@doscientos/ui'
import { ArrowDown, ArrowDownUp, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react'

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
  if (pages <= 1) return null
  return (
    <nav
      aria-label="Paginación"
      className="border-border text-muted-foreground flex min-h-12 flex-wrap items-center justify-between gap-2 border-t px-3 text-xs"
    >
      <span className="tabular-nums" aria-live="polite">
        {first}–{last} de {total}
      </span>
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="ghost"
          aria-label="Página anterior"
          isDisabled={page <= 1}
          onPress={() => onPage(page <= 2 ? undefined : page - 1)}
          className="!size-10 !min-w-0 !p-0"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </Button>
        <span className="tabular-nums">
          Página {page} de {pages}
        </span>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Página siguiente"
          isDisabled={page >= pages}
          onPress={() => onPage(page + 1)}
          className="!size-10 !min-w-0 !p-0"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}

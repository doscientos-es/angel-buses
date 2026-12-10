import { Pagination } from '@doscientos/ui'

import type { queryExpenses } from '../domain/expense-view'

export function ExpensePager({
  range,
  onPage,
}: {
  range: ReturnType<typeof queryExpenses>['range']
  onPage: (page: number) => void
}) {
  if (range.pageCount <= 1) return null
  return (
    <Pagination
      page={range.page}
      pageCount={range.pageCount}
      onPageChange={onPage}
      siblingCount={0}
      ariaLabel="Paginación de gastos"
      summary={
        <span className="text-muted-foreground text-xs tabular-nums">
          {range.first}–{range.last} de {range.total}
        </span>
      }
      className="border-border border-t px-3 py-2"
    />
  )
}

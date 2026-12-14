import { AutocompleteCombobox } from '@doscientos/ui'
import { useMemo, useState } from 'react'

import { customerOptions, findCustomers } from '../domain/customer-options'
import type { Service } from '../domain/operations'

export function CustomerCombobox({
  services,
  initial = '',
}: {
  services: readonly Service[]
  initial?: string
}) {
  const [query, setQuery] = useState(initial)
  const options = useMemo(() => customerOptions(services), [services])
  const matches = useMemo(() => findCustomers(options, query), [options, query])
  return (
    <AutocompleteCombobox
      name="customer"
      formValue="text"
      label="Cliente o grupo"
      placeholder="Busca por nombre"
      description="Elige un cliente anterior o escribe un nombre nuevo."
      emptyState="No hay coincidencias. Puedes usar el nombre escrito."
      items={matches}
      getItemKey={(item) => item.id}
      getItemLabel={(item) => item.label}
      filterMode="external"
      menuTrigger="focus"
      suggestion={false}
      allowsCustomValue
      isRequired
      validationBehavior="native"
      inputValue={query}
      onInputChange={(value) => setQuery(value.slice(0, 100))}
    />
  )
}

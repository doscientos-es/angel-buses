import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { AssignedResourceFilters } from './assigned-resource-filters'

type Option = { id: string; label: string }
type Field = {
  label: string
  items: Option[]
  getItemLabel: (option: Option) => string
  onChange: (key: string) => void
  placeholder?: string
}

const callbacks = vi.hoisted(() => ({ byLabel: new Map<string, (key: string) => void>() }))

vi.mock('@doscientos/ui', () => {
  const renderField = (kind: string, field: Field) => {
    callbacks.byLabel.set(field.label, field.onChange)
    return (
      <p data-kind={kind}>
        {field.label} · {field.placeholder} · {field.items.map(field.getItemLabel).join(' / ')}
      </p>
    )
  }
  return {
    AutocompleteCombobox: (field: Field) => renderField('search', field),
    SelectField: (field: Field) => renderField('select', field),
    Button: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  }
})

describe('assigned-service resource controls', () => {
  it('shows independent controls and includes vehicle plates in the searchable options', () => {
    const onDriver = vi.fn()
    const onVehicle = vi.fn()
    const html = renderToStaticMarkup(
      <AssignedResourceFilters
        drivers={[{ id: 'crew-a', name: 'María de prueba', initials: 'MP' }]}
        vehicles={Array.from({ length: 10 }, (_, index) => ({
          id: 'bus-' + index,
          name: 'Bus ' + index,
          plate: 'SIM-' + index,
          seats: 30,
        }))}
        driverId="crew-a"
        vehicleId="bus-0"
        onDriver={onDriver}
        onVehicle={onVehicle}
        onShowAll={vi.fn()}
      />,
    )
    expect(html).toContain('data-kind="select">Conductor')
    expect(html).toContain('data-kind="search">Vehículo')
    expect(html).toContain('Todos los conductores')
    expect(html).toContain('Todos los vehículos')
    expect(html).toContain('Busca por nombre o matrícula')
    expect(html).toContain('Bus 0 · SIM-0')
    expect(html).toContain('Limpiar recursos')
    callbacks.byLabel.get('Vehículo')?.('bus-2')
    expect(onVehicle).toHaveBeenCalledExactlyOnceWith('bus-2')
    expect(onDriver).not.toHaveBeenCalled()
  })
})

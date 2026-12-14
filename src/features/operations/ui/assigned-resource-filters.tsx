import { AutocompleteCombobox, Button, SelectField } from '@doscientos/ui'

import type { Driver, Vehicle } from '../domain/operations'

type ResourceOption = { id: string; label: string }
const all = '__all__'
const searchableAfter = 8

function ResourceFilter({
  label,
  allLabel,
  searchPlaceholder,
  options,
  value,
  onChange,
}: {
  label: string
  allLabel: string
  searchPlaceholder: string
  options: ResourceOption[]
  value: string | undefined
  onChange: (id: string) => void
}) {
  const items = [{ id: all, label: allLabel }, ...options]
  const select = (id: unknown) => onChange(typeof id === 'string' && id !== all ? id : '')
  const common = {
    label,
    items,
    className: 'min-w-0 w-full sm:w-56',
    getItemKey: (item: ResourceOption) => item.id,
    getItemLabel: (item: ResourceOption) => item.label,
    value: value ?? all,
    onChange: select,
  }
  return options.length > searchableAfter ? (
    <AutocompleteCombobox
      {...common}
      placeholder={searchPlaceholder}
      menuTrigger="focus"
      suggestion={false}
    />
  ) : (
    <SelectField {...common} />
  )
}

export function AssignedResourceFilters({
  drivers,
  vehicles,
  driverId,
  vehicleId,
  onDriver,
  onVehicle,
  onShowAll,
}: {
  drivers: Driver[]
  vehicles: Vehicle[]
  driverId: string | undefined
  vehicleId: string | undefined
  onDriver: (id: string) => void
  onVehicle: (id: string) => void
  onShowAll: () => void
}) {
  return (
    <div className="grid w-full min-w-0 grid-cols-2 items-end gap-2 sm:flex sm:w-auto sm:flex-wrap">
      <ResourceFilter
        label="Conductor"
        allLabel="Todos los conductores"
        searchPlaceholder="Busca por nombre"
        options={drivers.map(({ id, name }) => ({ id, label: name }))}
        value={driverId}
        onChange={onDriver}
      />
      <ResourceFilter
        label="Vehículo"
        allLabel="Todos los vehículos"
        searchPlaceholder="Busca por nombre o matrícula"
        options={vehicles.map(({ id, name, plate }) => ({
          id,
          label: plate ? name + ' · ' + plate : name,
        }))}
        value={vehicleId}
        onChange={onVehicle}
      />
      {driverId || vehicleId ? (
        <Button
          size="sm"
          variant="ghost"
          className="col-span-2 justify-self-start max-sm:min-h-11"
          onPress={onShowAll}
        >
          Limpiar recursos
        </Button>
      ) : null}
    </div>
  )
}

import {
  Button,
  Card,
  CardContent,
  FormDialog,
  IconButton,
  SearchField,
  SegmentedControl,
  SegmentedControlItem,
  SelectField,
  TextField,
  toast,
} from '@doscientos/ui'
import { BusFront, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'

import {
  driverFieldErrors,
  vehicleFieldErrors,
  type DriverField,
  type VehicleField,
  type ResourceAction,
} from '../application/resource-actions'
import { simulateLatency } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import {
  queryResources,
  resourceOrders,
  type ResourceKind,
  type ResourcesSearch,
} from '../domain/list-query'
import { licenceTypes, type Driver, type LicenceType } from '../domain/operations'
import { calendarToday } from '../domain/traffic-calendar'
import { ListPagination, nextOrder, SortControl, SortField } from './operation-list-controls'
import { EmptyBlock, WorkspacePage } from './operation-primitives'

type Editing =
  | { kind: ResourceKind; mode: 'edit'; id: string }
  | { kind: ResourceKind; mode: 'new' }
  | { kind: ResourceKind; mode: 'delete'; id: string }
  | null

const text = (data: FormData, key: string) => String(data.get(key) ?? '')

const licenceItems = licenceTypes.map((id) => ({ id, label: 'Carnet ' + id }))

/** Ficha del conductor como usuario: contacto, documento y carnet. */
type FieldErrors = Partial<Record<DriverField | VehicleField, string>>

function DriverProfileFields({
  driver,
  errors,
  onEdit,
}: {
  driver?: Driver
  errors: FieldErrors
  /** Al tocar un campo se borra su error. */
  onEdit: (field: DriverField) => void
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField
        name="email"
        errorMessage={errors.email}
        onChange={() => onEdit('email')}
        type="email"
        label="Correo electrónico"
        placeholder="nombre@torresbus.es"
        autoComplete="off"
        required
        maxLength={80}
        defaultValue={driver?.email ?? ''}
      />
      <TextField
        name="phone"
        errorMessage={errors.phone}
        onChange={() => onEdit('phone')}
        type="tel"
        inputMode="tel"
        label="Teléfono"
        placeholder="600 123 456"
        autoComplete="off"
        required
        maxLength={20}
        defaultValue={driver?.phone ?? ''}
      />
      <TextField
        name="document"
        errorMessage={errors.document}
        onChange={() => onEdit('document')}
        label="DNI o NIE (opcional)"
        placeholder="12345678Z"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={12}
        defaultValue={driver?.document ?? ''}
      />
      <SelectField
        name="licence"
        label="Tipo de carnet"
        items={licenceItems}
        getItemKey={(item) => item.id}
        getItemLabel={(item) => item.label}
        defaultValue={driver?.licence ?? 'D'}
      />
      <TextField
        name="licenceExpiry"
        errorMessage={errors.licenceExpiry}
        onChange={() => onEdit('licenceExpiry')}
        type="date"
        label="Caducidad del carnet (opcional)"
        defaultValue={driver?.licenceExpiry ?? ''}
      />
      <TextField
        name="hiredOn"
        errorMessage={errors.hiredOn}
        onChange={() => onEdit('hiredOn')}
        type="date"
        label="Fecha de alta"
        defaultValue={driver?.hiredOn ?? calendarToday()}
      />
    </div>
  )
}

export function ResourcesPage({
  search,
  onSearch,
}: {
  search: ResourcesSearch
  onSearch: (patch: Partial<ResourcesSearch>) => void
}) {
  const { workspace, manageResources } = useWorkspace()
  const { drivers, vehicles } = workspace.resources
  const kind = search.tab ?? 'drivers'
  const [editing, setEditing] = useState<Editing>(null)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const clearField = (field: DriverField | VehicleField) =>
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  const [saving, setSaving] = useState(false)
  const saveInFlight = useRef(false)
  const result = queryResources(workspace, kind, search)
  const { rows, counts } = result
  const target =
    editing && 'id' in editing
      ? workspace.resources[editing.kind].find((row) => row.id === editing.id)
      : undefined
  const order = (id: 'nombre' | 'asignaciones') => onSearch(nextOrder(search, id))

  function close() {
    setEditing(null)
    setError('')
    setFieldErrors({})
  }
  async function run(action: ResourceAction, message: string) {
    if (saveInFlight.current) return
    saveInFlight.current = true
    setSaving(true)
    setError('')
    try {
      await simulateLatency('server')
      manageResources(action)
      toast({ title: message, variant: 'success' })
      close()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar.')
    } finally {
      saveInFlight.current = false
      setSaving(false)
    }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    const id = target?.id
    if (kind === 'drivers') {
      const licence = text(data, 'licence')
      const name = text(data, 'name')
      const profile = {
        email: text(data, 'email'),
        phone: text(data, 'phone'),
        document: text(data, 'document'),
        licence: licenceTypes.includes(licence as LicenceType)
          ? (licence as LicenceType)
          : undefined,
        licenceExpiry: text(data, 'licenceExpiry'),
        hiredOn: text(data, 'hiredOn'),
      }
      // Primero se marcan los campos incorrectos; solo si todo está bien se guarda.
      const errors = driverFieldErrors(name, profile, drivers, id)
      setFieldErrors(errors)
      if (Object.keys(errors).length) return
      void run({ kind: 'saveDriver', id, name, profile }, 'Conductor guardado')
    } else {
      const name = text(data, 'name')
      const seats = text(data, 'seats')
      const plate = text(data, 'plate')
      const errors = vehicleFieldErrors(name, seats, plate, vehicles, id)
      setFieldErrors(errors)
      if (Object.keys(errors).length) return
      void run({ kind: 'saveVehicle', id, name, seats: Number(seats), plate }, 'Vehículo guardado')
    }
  }
  const Icon = kind === 'drivers' ? UserRound : BusFront
  const noun = kind === 'drivers' ? 'conductor' : 'vehículo'
  return (
    <WorkspacePage
      title="Conductores y vehículos"
      actions={
        <Button size="lg" onPress={() => setEditing({ kind, mode: 'new' })}>
          <Plus size={16} aria-hidden="true" /> Añadir {noun}
        </Button>
      }
    >
      <SegmentedControl
        aria-label="Tipo de recurso"
        value={kind}
        onChange={(v) => {
          if (v !== 'drivers' && v !== 'vehicles') return
          if (v !== kind) close()
          onSearch({ tab: v, pagina: undefined })
        }}
        className="grid w-full grid-cols-2 gap-0.5 sm:w-fit [&>*]:justify-center [&>*]:px-4"
      >
        <SegmentedControlItem value="drivers">Conductores · {drivers.length}</SegmentedControlItem>
        <SegmentedControlItem value="vehicles">Vehículos · {vehicles.length}</SegmentedControlItem>
      </SegmentedControl>
      <div className="flex flex-wrap items-end gap-2">
        <SearchField
          aria-label="Buscar recursos"
          placeholder={kind === 'drivers' ? 'Nombre del conductor' : 'Nombre o matrícula'}
          className="w-full sm:w-56"
          value={search.q ?? ''}
          onChange={(q) => onSearch({ q: q || undefined, pagina: undefined })}
        />
        <SortField
          className="sm:hidden"
          state={search}
          options={resourceOrders}
          defaultLabel="Nombre ↑"
          onChange={onSearch}
        />
      </div>
      {rows.length ? (
        <Card
          variant="flat"
          className="border-border bg-background min-w-0 gap-0 overflow-hidden rounded-lg border py-0"
        >
          <CardContent className="p-0">
            <div className="border-border bg-muted/40 text-muted-foreground hidden grid-cols-[minmax(0,1fr)_8rem_6rem] items-center gap-2 border-b px-3 text-xs sm:grid">
              <SortControl id="nombre" label="Nombre" state={search} onOrder={order} />
              <SortControl id="asignaciones" label="Servicios" state={search} onOrder={order} />
              <span className="text-right">Acciones</span>
            </div>
            <ul
              className="divide-border divide-y"
              aria-label={kind === 'drivers' ? 'Conductores' : 'Vehículos'}
            >
              {rows.map((row) => {
                const count = counts.get(row.id) ?? 0
                return (
                  <li
                    key={row.id}
                    className="hover:bg-muted/30 grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5 px-3 py-1 sm:grid-cols-[minmax(0,1fr)_8rem_6rem]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="bg-muted text-muted-foreground grid size-8 shrink-0 place-items-center rounded-md">
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold" title={row.name}>
                          {row.name}
                        </p>
                        {'seats' in row ? (
                          <p className="text-muted-foreground text-xs tabular-nums">
                            {row.seats} plazas{row.plate ? ' · ' + row.plate : ''}
                          </p>
                        ) : null}
                        <p className="text-muted-foreground text-xs tabular-nums sm:hidden">
                          {count} {count === 1 ? 'servicio' : 'servicios'}
                        </p>
                      </div>
                    </div>
                    <p className="text-muted-foreground hidden text-xs tabular-nums sm:block">
                      {count} {count === 1 ? 'servicio' : 'servicios'}
                    </p>
                    <div className="flex justify-end gap-1">
                      <IconButton
                        size="sm"
                        variant="ghost"
                        className="!size-10 !min-w-0 !p-0"
                        label={'Editar ' + row.name}
                        onPress={() => setEditing({ kind, mode: 'edit', id: row.id })}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        className="!size-10 !min-w-0 !p-0"
                        label={'Eliminar ' + row.name}
                        onPress={() => setEditing({ kind, mode: 'delete', id: row.id })}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </li>
                )
              })}
            </ul>
            <ListPagination {...result} onPage={(pagina) => onSearch({ pagina })} />
          </CardContent>
        </Card>
      ) : (
        <EmptyBlock
          title={
            search.q?.trim()
              ? 'No hay resultados para la búsqueda'
              : 'Aún no hay ' + (kind === 'drivers' ? 'conductores' : 'vehículos')
          }
        />
      )}
      <FormDialog
        open={editing?.mode === 'new' || editing?.mode === 'edit'}
        onOpenChange={(open) => !open && close()}
        title={(editing?.mode === 'edit' ? 'Editar ' : 'Añadir ') + noun}
        submitLabel="Guardar"
        pendingLabel="Guardando…"
        isPending={saving}
        cancelLabel="Cancelar"
        onSubmit={save}
        formProps={{ noValidate: true }}
      >
        <TextField
          key={target?.id ?? 'new'}
          name="name"
          label={kind === 'drivers' ? 'Nombre y apellidos' : 'Nombre del vehículo'}
          placeholder={kind === 'drivers' ? 'P. ej. Marta Vidal' : 'P. ej. Autocar 05'}
          autoComplete="off"
          required
          minLength={2}
          maxLength={60}
          defaultValue={target?.name ?? ''}
          errorMessage={
            fieldErrors.name ?? (error && !/plazas|cabe/iu.test(error) ? error : undefined)
          }
          onChange={() => {
            clearField('name')
            setError('')
          }}
        />
        {kind === 'drivers' ? (
          <DriverProfileFields
            key={target?.id ?? 'new'}
            driver={target && 'initials' in target ? target : undefined}
            errors={fieldErrors}
            onEdit={clearField}
          />
        ) : null}
        {kind === 'vehicles' ? (
          <>
            <TextField
              name="seats"
              label="Plazas"
              placeholder="P. ej. 55"
              type="number"
              inputMode="numeric"
              autoComplete="off"
              min={1}
              max={90}
              required
              defaultValue={String(target && 'seats' in target ? target.seats : '')}
              errorMessage={
                fieldErrors.seats ?? (error && /plazas|cabe/iu.test(error) ? error : undefined)
              }
              onChange={() => {
                clearField('seats')
                setError('')
              }}
            />
            <TextField
              name="plate"
              label="Matrícula (opcional)"
              placeholder="P. ej. 1234 ABC"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={20}
              errorMessage={fieldErrors.plate}
              onChange={() => clearField('plate')}
              defaultValue={target && 'plate' in target ? target.plate : ''}
            />
          </>
        ) : null}
      </FormDialog>
      <FormDialog
        open={editing?.mode === 'delete'}
        onOpenChange={(open) => !open && close()}
        title={'Eliminar ' + noun}
        submitLabel="Eliminar"
        pendingLabel="Eliminando…"
        isPending={saving}
        cancelLabel="Cancelar"
        onSubmit={() =>
          target &&
          void run(
            kind === 'drivers'
              ? { kind: 'removeDriver', id: target.id }
              : { kind: 'removeVehicle', id: target.id },
            'Recurso eliminado',
          )
        }
      >
        <p className="text-sm">¿Eliminar «{target?.name}»? Esta acción no se puede deshacer.</p>
        {error ? (
          <p role="alert" className="text-sm text-[#8e2533]">
            {error}
          </p>
        ) : null}
      </FormDialog>
    </WorkspacePage>
  )
}

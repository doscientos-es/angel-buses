import {
  Button,
  Card,
  CardContent,
  FormDialog,
  SegmentedControl,
  SegmentedControlItem,
  TextField,
  toast,
} from '@doscientos/ui'
import { BusFront, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import type { ResourceAction } from '../application/resource-actions'
import { useWorkspace } from '../application/workspace'
import { simulateLatency } from '../infrastructure/latency'
import { EmptyBlock, WorkspacePage } from './operation-primitives'

type Kind = 'drivers' | 'vehicles'
type Editing =
  | { kind: Kind; mode: 'edit'; id: string }
  | { kind: Kind; mode: 'new' }
  | { kind: Kind; mode: 'delete'; id: string }
  | null

const text = (data: FormData, key: string) => String(data.get(key) ?? '')

export function ResourcesPage() {
  const { workspace, manageResources } = useWorkspace()
  const { drivers, vehicles } = workspace.resources
  const [kind, setKind] = useState<Kind>('drivers')
  const [editing, setEditing] = useState<Editing>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const rows = kind === 'drivers' ? drivers : vehicles
  const target = editing && 'id' in editing ? rows.find((row) => row.id === editing.id) : undefined
  const usage = (id: string) =>
    workspace.services.filter(
      (s) =>
        ['assigned', 'published'].includes(s.stage) &&
        (kind === 'drivers' ? s.driverId === id : s.vehicleId === id),
    ).length

  function close() {
    setEditing(null)
    setError('')
  }
  async function run(action: ResourceAction, message: string) {
    if (saving) return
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
      setSaving(false)
    }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    const id = target?.id
    if (kind === 'drivers')
      void run({ kind: 'saveDriver', id, name: text(data, 'name') }, 'Conductor guardado')
    else
      void run(
        {
          kind: 'saveVehicle',
          id,
          name: text(data, 'name'),
          seats: Number(text(data, 'seats')),
          plate: text(data, 'plate'),
        },
        'Vehículo guardado',
      )
  }
  const Icon = kind === 'drivers' ? UserRound : BusFront
  const noun = kind === 'drivers' ? 'conductor' : 'vehículo'
  return (
    <WorkspacePage
      title="Conductores y vehículos"
      actions={
        <Button size="sm" onPress={() => setEditing({ kind, mode: 'new' })}>
          <Plus size={16} aria-hidden="true" /> Añadir {noun}
        </Button>
      }
    >
      <SegmentedControl
        aria-label="Tipo de recurso"
        value={kind}
        onChange={(v) => setKind(v as Kind)}
        className="grid w-full grid-cols-2 gap-0.5 sm:w-fit [&>*]:justify-center [&>*]:px-4"
      >
        <SegmentedControlItem value="drivers">Conductores · {drivers.length}</SegmentedControlItem>
        <SegmentedControlItem value="vehicles">Vehículos · {vehicles.length}</SegmentedControlItem>
      </SegmentedControl>
      {kind === 'drivers' ? (
        <p className="text-muted-foreground max-w-2xl text-xs">
          Cada conductor puede entrar con su propia cuenta desde «Elige tu cuenta» y solo ve sus
          servicios y gastos.
        </p>
      ) : null}
      {rows.length ? (
        <Card
          variant="flat"
          className="border-border bg-background max-w-3xl gap-0 rounded-xl border py-0"
        >
          <CardContent className="p-0">
            <ul
              className="divide-border divide-y"
              aria-label={kind === 'drivers' ? 'Conductores' : 'Vehículos'}
            >
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="bg-accent text-accent-foreground grid size-9 shrink-0 place-items-center rounded-lg">
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{row.name}</p>
                      <p className="text-muted-foreground text-xs tabular-nums">
                        {'seats' in row ? row.seats + ' plazas · ' + row.plate : 'Conductor'}
                      </p>
                    </div>
                  </div>
                  <p
                    className={
                      'ml-auto text-xs tabular-nums ' +
                      (usage(row.id) ? 'font-semibold' : 'text-muted-foreground')
                    }
                  >
                    {usage(row.id)} {usage(row.id) === 1 ? 'servicio' : 'servicios'}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={'Editar ' + row.name}
                      onPress={() => setEditing({ kind, mode: 'edit', id: row.id })}
                    >
                      <Pencil size={14} aria-hidden="true" /> Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={'Eliminar ' + row.name}
                      onPress={() => setEditing({ kind, mode: 'delete', id: row.id })}
                    >
                      <Trash2 size={14} aria-hidden="true" /> Eliminar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : (
        <EmptyBlock title={'Aún no hay ' + (kind === 'drivers' ? 'conductores' : 'vehículos')} />
      )}
      <FormDialog
        open={editing?.mode === 'new' || editing?.mode === 'edit'}
        onOpenChange={(open) => !open && close()}
        title={(editing?.mode === 'edit' ? 'Editar ' : 'Añadir ') + noun}
        submitLabel="Guardar"`n        pendingLabel="Guardando…"`n        isPending={saving}
        cancelLabel="Cancelar"
        onSubmit={save}
      >
        <TextField
          key={target?.id ?? 'new'}
          name="name"
          label={kind === 'drivers' ? 'Nombre y apellidos' : 'Nombre del vehículo'}
          placeholder={kind === 'drivers' ? 'P. ej. Marta Vidal' : 'P. ej. Autocar 05'}
          description={
            kind === 'drivers'
              ? 'Así aparecerá en Tráfico y en su cuenta de conductor.'
              : 'Nombre interno para reconocerlo al asignar servicios.'
          }
          autoComplete="off"
          required
          minLength={2}
          maxLength={60}
          defaultValue={target?.name ?? ''}
          errorMessage={error && !/plazas|cabe/iu.test(error) ? error : undefined}
        />
        {kind === 'vehicles' ? (
          <>
            <TextField
              name="seats"
              label="Plazas"
              placeholder="P. ej. 55"
              description="Entre 1 y 90. Tráfico no asignará grupos más grandes."
              type="number"
              inputMode="numeric"
              autoComplete="off"
              min={1}
              max={90}
              required
              defaultValue={String(target && 'seats' in target ? target.seats : '')}
              errorMessage={error && /plazas|cabe/iu.test(error) ? error : undefined}
            />
            <TextField
              name="plate"
              label="Matrícula o identificador"
              placeholder="P. ej. 1234 ABC"
              description="Opcional."
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={20}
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

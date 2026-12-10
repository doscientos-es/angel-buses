import { Button, FormDialog, SelectField, TextareaField, TextField, toast } from '@doscientos/ui'
import { Pencil, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { canChange, useDemoAuth } from '@/features/access'

import { simulateLatency, useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import type { Channel, Service } from '../domain/operations'

const channels: Channel[] = ['Correo', 'WhatsApp', 'Web', 'Teléfono']

/** Editar los datos de contacto de la solicitud o eliminarla (si aún no hay asignación ni cobros). */
export function RequestManageActions({ service }: { service: Service }) {
  const { account } = useDemoAuth()
  const { remove } = useWorkspace()
  const { run, error, pending } = useServiceAction(service.reference)
  const [removing, setRemoving] = useState(false)
  const [mode, setMode] = useState<'edit' | 'delete' | null>(null)
  const [channel, setChannel] = useState<Channel>(service.channel)
  const [removeError, setRemoveError] = useState('')
  const locked = service.invoices.length > 0
  if (!canChange(account, 'edit') && !canChange(account, 'remove')) return null

  function save(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    void run({
      kind: 'edit',
      customer: String(data.get('customer') ?? ''),
      message: String(data.get('message') ?? ''),
      channel,
    }).then((done) => {
      if (!done) return
      toast({ title: 'Solicitud actualizada', variant: 'success' })
      setMode(null)
    })
  }
  async function confirmRemove() {
    if (removing) return
    setRemoving(true)
    setRemoveError('')
    try {
      await simulateLatency('server')
      remove(service.reference)
      toast({ title: 'Solicitud ' + service.reference + ' eliminada', variant: 'success' })
      setMode(null)
    } catch (cause) {
      setRemoveError(cause instanceof Error ? cause.message : 'No se pudo eliminar.')
    } finally {
      setRemoving(false)
    }
  }
  return (
    <div className="flex gap-1">
      {canChange(account, 'edit') ? (
        <Button
          size="sm"
          variant="ghost"
          isDisabled={locked}
          aria-label={'Editar datos de ' + service.reference}
          onPress={() => {
            setChannel(service.channel)
            setMode('edit')
          }}
        >
          <Pencil size={14} aria-hidden="true" /> Editar
        </Button>
      ) : null}
      {canChange(account, 'remove') ? (
        <Button
          size="sm"
          variant="ghost"
          aria-label={'Eliminar ' + service.reference}
          onPress={() => {
            setRemoveError('')
            setMode('delete')
          }}
        >
          <Trash2 size={14} aria-hidden="true" /> Eliminar
        </Button>
      ) : null}
      <FormDialog
        open={mode === 'edit'}
        onOpenChange={(open) => !open && setMode(null)}
        title={'Editar ' + service.reference}
        submitLabel="Guardar cambios"
        pendingLabel="Guardando…"
        isPending={pending}
        cancelLabel="Cancelar"
        onSubmit={save}
      >
        <TextField
          name="customer"
          label="Cliente o grupo"
          placeholder="P. ej. Escola Can Riu"
          autoComplete="organization"
          defaultValue={service.customer}
          required
          maxLength={100}
        />
        <SelectField
          label="Canal"
          items={channels.map((id) => ({ id }))}
          getItemKey={(item) => item.id}
          getItemLabel={(item) => item.id}
          value={channel}
          onChange={(value) => {
            const next = channels.find((id) => id === value)
            if (next) setChannel(next)
          }}
        />
        <TextareaField
          name="message"
          label="Mensaje o notas"
          placeholder="Fecha, origen, destino, horarios y viajeros"
          description="Texto original del cliente. La extracción de datos se basa en él."
          defaultValue={service.message}
          required
          maxLength={1600}
        />
        {error ? (
          <p role="alert" className="text-sm text-[#8e2533]">
            {error}
          </p>
        ) : null}
      </FormDialog>
      <FormDialog
        open={mode === 'delete'}
        onOpenChange={(open) => !open && setMode(null)}
        title={'Eliminar ' + service.reference}
        submitLabel="Eliminar solicitud"
        pendingLabel="Eliminando…"
        isPending={removing}
        cancelLabel="Cancelar"
        onSubmit={() => void confirmRemove()}
      >
        <p className="text-sm">
          ¿Eliminar la solicitud de {service.customer}? Se pierde su historial y no se puede
          deshacer.
        </p>
        {removeError ? (
          <p role="alert" className="text-sm text-[#8e2533]">
            {removeError}
          </p>
        ) : null}
      </FormDialog>
    </div>
  )
}

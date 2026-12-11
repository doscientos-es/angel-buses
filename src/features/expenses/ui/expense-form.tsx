import { Button, ResponsiveDialog, SelectField, TextField, toast } from '@doscientos/ui'
import { Camera, ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'

import { shortDate, simulateLatency, useResources, type Service } from '@/features/operations'

import { useExpenses } from '../application/expenses'
import { receiptFromFile } from '../application/receipts'
import {
  MAX_DESCRIPTION,
  MAX_RECEIPTS,
  categories,
  categoryLabels,
  parseEuros,
  type ExpenseCategory,
  type Receipt,
} from '../domain/expenses'
import { categoryIcons } from './expense-primitives'
import { ReceiptViewer } from './receipt-viewer'

function ExpenseFormBody({
  services,
  initialRef,
  onDone,
}: {
  services: Service[]
  initialRef?: string
  onDone: () => void
}) {
  const { create } = useExpenses()
  const first = services.find((s) => s.reference === initialRef) ?? services[0]
  const [serviceRef, setServiceRef] = useState(first?.reference ?? '')
  const service = services.find((s) => s.reference === serviceRef)
  const [category, setCategory] = useState<ExpenseCategory>('fuel')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(first?.trip.date ?? '')
  const [description, setDescription] = useState('')
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [preview, setPreview] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const vehicle = useResources().vehicles.find((v) => v.id === service?.vehicleId)

  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])].slice(0, MAX_RECEIPTS - receipts.length)
    event.target.value = ''
    if (!files.length) return
    setBusy(true)
    setError('')
    const added: Receipt[] = []
    for (const file of files) {
      try {
        added.push(await receiptFromFile(file))
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'No se pudo añadir la fotografía.')
      }
    }
    setReceipts((previous) => [...previous, ...added].slice(0, MAX_RECEIPTS))
    setBusy(false)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await simulateLatency('server')
      create({ serviceRef, category, cents: parseEuros(amount), date, description, receipts })
      toast({
        title: 'Gasto registrado',
        description: 'Queda pendiente de validar.',
        variant: 'success',
      })
      onDone()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar el gasto.')
    } finally {
      setSaving(false)
    }
  }
  const full = receipts.length >= MAX_RECEIPTS
  /** Muestra el error junto al campo al que se refiere; el resto, en el aviso general. */
  const fieldPattern = /importe|fecha|descripci/iu
  const fieldError = (pattern: RegExp) => (pattern.test(error) ? error : undefined)
  return (
    <form onSubmit={(event) => void submit(event)} className="grid gap-4" noValidate>
      <SelectField
        label="Servicio"
        items={services}
        getItemKey={(s) => s.reference}
        getItemLabel={(s) => s.reference + ' · ' + s.customer + ' · ' + shortDate(s.trip.date)}
        value={serviceRef}
        description={vehicle ? 'Vehículo: ' + vehicle.name : undefined}
        onChange={(value) => {
          if (typeof value !== 'string') return
          setServiceRef(value)
          setDate(services.find((s) => s.reference === value)?.trip.date ?? date)
        }}
      />
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Categoría</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((id) => {
            const Icon = categoryIcons[id]
            return (
              <label
                key={id}
                className="border-border text-muted-foreground hover:bg-muted hover:text-foreground has-[:checked]:border-primary has-[:checked]:bg-accent has-[:checked]:text-accent-foreground has-[:focus-visible]:outline-primary inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold whitespace-nowrap transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
              >
                <input
                  type="radio"
                  name="category"
                  value={id}
                  checked={category === id}
                  onChange={() => setCategory(id)}
                  className="sr-only"
                />
                <Icon size={15} aria-hidden="true" />
                {categoryLabels[id]}
              </label>
            )
          })}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Importe"
          prefix="€"
          inputMode="decimal"
          placeholder="0,00"
          autoComplete="off"
          required
          value={amount}
          onChange={setAmount}
          errorMessage={fieldError(/importe/iu)}
        />
        <TextField
          label="Fecha del gasto"
          type="date"
          required
          value={date}
          onChange={setDate}
          errorMessage={fieldError(/fecha/iu)}
        />
      </div>
      <TextField
        label="Descripción"
        placeholder="P. ej. Repostaje antes de salir"
        description={description.length + ' / ' + MAX_DESCRIPTION}
        autoComplete="off"
        required
        maxLength={MAX_DESCRIPTION}
        value={description}
        onChange={setDescription}
        errorMessage={fieldError(/descripci/iu)}
      />
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">
          Fotografías del justificante{' '}
          <span className="text-muted-foreground font-normal">
            ({receipts.length}/{MAX_RECEIPTS})
          </span>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-12"
            isDisabled={full || busy}
            onPress={() => camera.current?.click()}
          >
            <Camera size={18} aria-hidden="true" /> Hacer foto
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-12"
            isDisabled={full || busy}
            onPress={() => gallery.current?.click()}
          >
            <ImagePlus size={18} aria-hidden="true" /> Galería
          </Button>
        </div>
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-label="Hacer foto del justificante"
          onChange={(e) => void addFiles(e)}
        />
        <input
          ref={gallery}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label="Elegir fotografías de la galería"
          onChange={(e) => void addFiles(e)}
        />
        {busy ? (
          <p role="status" className="text-muted-foreground text-xs">
            Preparando fotografía…
          </p>
        ) : null}
        {receipts.length ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {receipts.map((receipt, index) => (
              <li
                key={receipt.id}
                className="border-border bg-muted relative aspect-square overflow-hidden rounded-lg border"
              >
                <button
                  type="button"
                  className="block size-full"
                  aria-label={'Previsualizar fotografía ' + (index + 1)}
                  onClick={() => setPreview(index)}
                >
                  <img src={receipt.dataUrl} alt="" className="size-full object-cover" />
                </button>
                <button
                  type="button"
                  aria-label={'Eliminar fotografía ' + (index + 1)}
                  onClick={() => setReceipts((list) => list.filter((r) => r.id !== receipt.id))}
                  className="absolute top-1 right-1 grid size-10 place-items-center rounded-full bg-black/65 text-white"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-xs">
            Añade una foto del ticket para que administración pueda validarlo.
          </p>
        )}
      </fieldset>
      {error && !fieldPattern.test(error) ? (
        <p role="alert" className="rounded-md bg-[#fff0f2] px-3 py-2 text-sm text-[#8e2533]">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        className="min-h-12 w-full"
        isPending={saving}
        pendingLabel="Guardando gasto…"
        isDisabled={busy || !service}
      >
        Guardar gasto
      </Button>
      <ReceiptViewer
        receipts={receipts}
        index={preview}
        onIndex={setPreview}
        onClose={() => setPreview(null)}
      />
    </form>
  )
}

export function ExpenseFormDialog({
  open,
  onOpenChange,
  services,
  initialRef,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  services: Service[]
  initialRef?: string
}) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar gasto"
      description="Se guardará como pendiente de validar."
      size="md"
    >
      <ExpenseFormBody
        services={services}
        initialRef={initialRef}
        onDone={() => onOpenChange(false)}
      />
    </ResponsiveDialog>
  )
}

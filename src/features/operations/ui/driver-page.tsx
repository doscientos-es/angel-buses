import {
  Badge,
  Button,
  Card,
  CardContent,
  FormDialog,
  SelectField,
  TextField,
} from '@doscientos/ui'
import { BusFront, CalendarClock, Camera, Receipt, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { useDemoAuth } from '@/features/access'

import { useServiceAction } from '../application/service-hooks'
import { useWorkspace } from '../application/workspace'
import { crew, shortDate, vehicleFleet, type Service } from '../domain/operations'
import { EmptyBlock, RouteLabel, TripPin, WorkspacePage } from './operation-primitives'

export function DriverPage({
  driverId,
  onDriver,
}: {
  driverId?: string
  onDriver: (id: string) => void
}) {
  const { workspace } = useWorkspace()
  const { account } = useDemoAuth()
  const identity = account?.role === 'driver' ? account.driverId : driverId
  const driver = crew.find((item) => item.id === identity) ?? crew[0]
  const listed = workspace.services
    .filter((s) => s.stage === 'published' && s.driverId === driver?.id)
    .sort((a, b) => (a.trip.date + a.trip.departure).localeCompare(b.trip.date + b.trip.departure))
  return (
    <WorkspacePage
      title="Servicios asignados"
      actions={
        account?.role === 'admin' ? (
          <SelectField
            label="Conductor"
            items={crew}
            getItemKey={(item) => item.id}
            getItemLabel={(item) => item.name}
            value={driver?.id ?? ''}
            onChange={(id) => {
              if (typeof id === 'string') onDriver(id)
            }}
          />
        ) : null
      }
    >
      <div className="grid max-w-xl gap-3">
        {account?.role === 'admin' ? (
          <p className="text-muted-foreground text-xs">Servicios publicados para {driver?.name}.</p>
        ) : null}
        {listed.map((s) => (
          <Card
            key={s.reference}
            variant="flat"
            className="border-border bg-background gap-0 rounded-xl border py-0"
          >
            <CardContent className="grid gap-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">{s.reference}</p>
                  <h2 className="mt-1 text-lg font-bold">{s.customer}</h2>
                </div>
                <Badge variant="success">Publicado</Badge>
              </div>
              <p className="text-sm font-semibold">
                <TripPin>
                  <RouteLabel trip={s.trip} />
                </TripPin>
              </p>
              <ul className="border-border grid gap-2 border-t pt-3 text-[13px]">
                <li className="flex items-center gap-2">
                  <CalendarClock size={17} aria-hidden="true" />
                  {shortDate(s.trip.date)} · {s.trip.departure}–{s.trip.arrival}
                </li>
                <li className="flex items-center gap-2">
                  <BusFront size={17} aria-hidden="true" />
                  {vehicleFleet.find((v) => v.id === s.vehicleId)?.name}
                </li>
                <li className="flex items-center gap-2">
                  <Users size={17} aria-hidden="true" />
                  {s.trip.passengers} viajeros
                </li>
              </ul>
              {account?.role === 'driver' ? (
                <Link
                  to="/gastos"
                  search={{ servicio: s.reference }}
                  className="border-border text-primary flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold"
                >
                  <Receipt size={17} aria-hidden="true" /> Registrar gasto de este servicio
                </Link>
              ) : null}
            </CardContent>
          </Card>
        ))}
        {!listed.length ? <EmptyBlock title="No tienes servicios publicados" /> : null}
      </div>
    </WorkspacePage>
  )
}

function DriverExpenses({ service }: { service: Service }) {
  const [open, setOpen] = useState(false)
  const [photo, setPhoto] = useState<string>()
  const [photoName, setPhotoName] = useState('')
  const { run, error } = useServiceAction(service.reference)
  const expenses = service.expenses ?? []
  function submit(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget)
    const rawDescription = data.get('description')
    const rawAmount = data.get('amount')
    const description = typeof rawDescription === 'string' ? rawDescription : ''
    const euros = (typeof rawAmount === 'string' ? rawAmount : '').trim().replace(',', '.')
    const cents = euros ? Math.round(Number(euros) * 100) : 0
    if (!euros && !photo) return
    if (run({ kind: 'expense', description, cents, photo })) {
      setOpen(false)
      setPhoto(undefined)
      setPhotoName('')
    }
  }
  return (
    <section className="border-border grid gap-2 border-t pt-3" aria-label="Gastos del servicio">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <Receipt size={16} aria-hidden="true" />
          Gastos
        </h3>
        <Button size="sm" variant="outline" onPress={() => setOpen(true)}>
          Añadir gasto
        </Button>
      </div>
      {expenses.length ? (
        <ul className="grid gap-2 text-sm">
          {expenses.map((item) => (
            <li
              key={item.id}
              className="bg-muted/50 flex items-center justify-between gap-3 rounded-lg p-2.5"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{item.description}</span>
                <span className="text-muted-foreground text-xs">
                  {item.createdAt}
                  {item.photo ? ' · Foto adjunta' : ''}
                </span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {(item.cents / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-xs">Aún no hay gastos registrados.</p>
      )}
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Añadir gasto"
        description="Puedes indicar el gasto, adjuntar una foto del justificante o hacer ambas cosas."
        submitLabel="Guardar gasto"
        cancelLabel="Cancelar"
        onSubmit={submit}
      >
        <TextField
          name="description"
          label="Concepto"
          placeholder="Peaje, combustible, parking…"
          maxLength={120}
        />
        <TextField name="amount" label="Importe" placeholder="0,00" inputMode="decimal" />
        <label className="border-border flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium">
          <Camera size={17} aria-hidden="true" />
          {photoName || 'Adjuntar foto del justificante'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (!file) return
              setPhotoName(file.name)
              const reader = new FileReader()
              reader.onload = () =>
                setPhoto(typeof reader.result === 'string' ? reader.result : undefined)
              reader.readAsDataURL(file)
            }}
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-[#8e2533]">
            {error}
          </p>
        ) : null}
      </FormDialog>
    </section>
  )
}

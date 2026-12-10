import { defaultResources, fallbackTrip, type Service, type Workspace } from '../domain/operations'
import { createCatalogSamples } from './sample-catalog'
import { confirmedAfter, pendingSince } from './sample-confirmations'

const focusMessage = [
  'Hola, necesitamos un autocar para 46 personas el 18/12/2026.',
  'Salida de Mataró a las 08:15 y vuelta a las 18:30. Vamos a Girona.',
  '¿Podéis enviarnos un presupuesto de ida y vuelta? Gracias.',
].join('\n')
const realShape = (reference: string, detail: Partial<Service>): Service => ({
  reference,
  customer: '',
  received: '10 dic · 09:14',
  channel: 'Correo',
  message: '',
  trip: { ...fallbackTrip },
  stage: 'new',
  payments: 0,
  events: [],
  invoices: [],
  ...detail,
})
const day = '2026-12-18'
/** Los plazos de confirmación de las muestras son relativos a `now` para verlos en vivo. */
export const createFixture = (now = Date.now()): Workspace => ({
  version: 2,
  clockOffsetMs: 0,
  resources: structuredClone(defaultResources),
  services: [
    realShape('TB-0261', {
      customer: 'Institut Montclar',
      message: focusMessage,
      events: [{ title: 'Solicitud recibida por correo', date: '10 dic · 09:14' }],
    }),
    realShape('TB-0260', {
      customer: 'Club Esportiu del Bosc',
      received: '10 dic · 08:53',
      channel: 'WhatsApp',
      message:
        'Buenas, somos 22 y buscamos minibús Mataró – Vic, 19/12/2026. Salida a las 09:00 y regreso a las 15:00.',
      events: [{ title: 'Solicitud recibida por WhatsApp', date: '10 dic · 08:53' }],
    }),
    realShape('TB-0259', {
      customer: 'Ateneu Tramuntana',
      received: '9 dic · 17:20',
      channel: 'Web',
      stage: 'quoted',
      quoteCents: 42700,
      trip: {
        date: '2026-12-19',
        departure: '14:30',
        arrival: '20:15',
        origin: 'Granollers',
        destination: 'Barcelona',
        passengers: 18,
        kilometers: 70,
      },
      message: 'Servicio de tarde para el grupo del Ateneu.',
      events: [{ title: 'Presupuesto enviado en la demo', date: '9 dic · 18:05' }],
      confirmation: pendingSince(now, 30),
    }),
    realShape('TB-0258', {
      customer: 'Viatges Litoral',
      channel: 'Teléfono',
      received: '9 dic · 12:28',
      stage: 'booked',
      quoteCents: 68400,
      trip: {
        date: day,
        departure: '07:30',
        arrival: '16:00',
        origin: 'Barcelona',
        destination: 'La Roca',
        passengers: 31,
        kilometers: 90,
      },
      message: 'Traslado de grupo con salida desde la estación.',
      payments: 20520,
      confirmation: confirmedAfter(now, 70, 40),
      events: [{ title: 'Reserva confirmada', date: '9 dic · 15:45' }],
    }),
    realShape('TB-0257', {
      customer: 'Escola Can Riu',
      channel: 'Web',
      stage: 'published',
      quoteCents: 51200,
      trip: {
        date: day,
        departure: '08:00',
        arrival: '16:30',
        origin: 'Badalona',
        destination: 'Sant Celoni',
        passengers: 50,
        kilometers: 105,
      },
      vehicleId: 'flota-01',
      driverId: 'conductor-01',
      payments: 15360,
      events: [{ title: 'Servicio publicado al conductor', date: '9 dic · 13:15' }],
      invoices: [],
    }),
    realShape('TB-0256', {
      customer: 'Grup Vora Mar',
      channel: 'Correo',
      stage: 'assigned',
      quoteCents: 63800,
      trip: {
        date: day,
        departure: '19:00',
        arrival: '22:30',
        origin: 'Sabadell',
        destination: 'Barcelona',
        passengers: 37,
        kilometers: 75,
      },
      vehicleId: 'flota-02',
      driverId: 'conductor-02',
      events: [{ title: 'Vehículo y conductor asignados', date: '9 dic · 14:15' }],
    }),
    ...createCatalogSamples(now),
  ],
})
export const fixture = createFixture()

import {
  crew,
  suggestedDeposit,
  vehicleFleet,
  type Channel,
  type DemoInvoice,
  type Service,
  type Stage,
} from '../domain/operations'

const customers = [
  'Escola Bosc Clar',
  'Club Mar Endins',
  'Fundació Camins Oberts',
  'Viatges Estació Nord',
  'Coral Pedra Blanca',
  'Associació Riu Blau',
  'Institut de la Verneda Alta',
  'Viatges Camí de Sal',
  'Equip Vila Nova',
  'Escola Serra Llarga',
  'Club Atlètic Fanal',
  'Ateneu Far de Mar',
  'Centre Cultural del Pla',
  'Viatges Tramuntana Nord',
  'Grup Cingle Verd',
  'Amics de la Vall',
  'Escola Mar de Pi',
  'Club Natació Mirall',
  'Centre Esportiu del Roure',
  'Coral Nou Horitzó',
  'Comunitat Pati de Mar',
  'Viatges Llum de Costa',
  'Associació Camins de Pedra',
  'Grup Camí dels Pins',
]
const channels: Channel[] = ['Correo', 'WhatsApp', 'Web', 'Teléfono']
const stages: Stage[] = [
  'new',
  'draft',
  'quoted',
  'booked',
  'assigned',
  'published',
  'published',
  'published',
]
const routes = [
  ['Barcelona', 'Manresa', 112],
  ['Mataró', 'Vic', 118],
  ['Sabadell', 'Sitges', 132],
  ['Granollers', 'Tarragona', 210],
  ['Badalona', 'Girona', 190],
  ['Barcelona', 'Montserrat', 121],
] as const
const tripSlots = [
  ['07:45', '11:30'],
  ['12:15', '15:45'],
  ['16:30', '19:15'],
  ['19:45', '23:00'],
] as const
const days = ['17', '20', '21', '22', '23', '24']
export const catalogSamples: Service[] = customers.map((customer, index) => {
  const reference = 'TB-' + String(255 - index).padStart(4, '0')
  const [origin, destination, kilometers] = routes[index % routes.length] ?? routes[0]
  const [departure, arrival] = tripSlots[index % 4] ?? tripSlots[0]
  const date = '2026-12-' + (days[Math.floor(index / 4)] ?? '24')
  const stage = stages[index % stages.length] ?? 'new'
  const channel = channels[index % channels.length] ?? 'Correo'
  const assigned = stage === 'assigned' || stage === 'published'
  const published = stage === 'published'
  const vehicle = vehicleFleet[index % vehicleFleet.length]
  const driver = crew[index % crew.length]
  const passengers = assigned
    ? Math.min(vehicle?.seats ?? 19, 15 + (index % 31))
    : 17 + (index % 34)
  const quote = 37_000 + index * 2_350
  const advance = suggestedDeposit(quote)
  const invoices: DemoInvoice[] =
    published && index % 3 === 0
      ? [{ id: reference + '-F1', kind: 'deposit', cents: advance }]
      : published && index % 3 === 1
        ? [{ id: reference + '-F1', kind: 'single', cents: quote }]
        : []
  return {
    reference,
    customer,
    received: 8 - (index % 4) + ' dic · ' + departure,
    channel,
    message:
      'Necesitamos transporte de ' +
      origin +
      ' a ' +
      destination +
      ' para ' +
      passengers +
      ' personas el ' +
      date +
      '. Salida ' +
      departure +
      ' y regreso ' +
      arrival +
      '.',
    stage,
    trip: { date, departure, arrival, origin, destination, passengers, kilometers },
    ...(stage !== 'new' ? { quoteCents: quote } : {}),
    ...(stage === 'quoted' ? { followUp: 'En 2 días' } : {}),
    ...(assigned ? { vehicleId: vehicle?.id, driverId: driver?.id } : {}),
    ...(assigned || stage === 'booked' ? { advanceCents: advance } : {}),
    payments: invoices.some((row) => row.kind === 'single') ? quote : assigned ? advance : 0,
    invoices,
    events: [
      {
        title: published
          ? 'Servicio publicado al conductor'
          : assigned
            ? 'Asignación guardada'
            : 'Solicitud registrada por ' + channel,
        date: '8 dic · ' + departure,
      },
    ],
  }
})

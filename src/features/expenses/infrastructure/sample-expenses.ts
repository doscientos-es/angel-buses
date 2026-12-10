import type { Expense } from '../domain/expenses'
import { demoReceipt } from './demo-tickets'

const HOUR = 3_600_000
type Seed = Omit<Expense, 'id' | 'createdAt' | 'demo' | 'receipts'> & {
  agoHours: number
  tickets: Parameters<typeof demoReceipt>[1][]
}
const marta = { driverId: 'conductor-01' }
const luis = { driverId: 'conductor-02' }

const seeds: Seed[] = [
  {
    ...marta,
    serviceRef: 'TB-0257',
    vehicleId: 'flota-01',
    category: 'fuel',
    cents: 6240,
    date: '2026-12-18',
    description: 'Repostaje antes de la salida',
    status: 'approved',
    reviewedBy: 'Alicia Moreno',
    agoHours: 20,
    tickets: [
      {
        merchant: 'Estació de Servei Ponent',
        address: 'C. Industria 14 · Badalona',
        date: '2026-12-18',
        time: '06:48',
        lines: [['Diésel 41,6 L x 1,50', 62.4]],
        payment: 'Tarjeta flota ****4821',
        number: '0457-1182',
      },
    ],
  },
  {
    ...marta,
    serviceRef: 'TB-0257',
    vehicleId: 'flota-01',
    category: 'tolls',
    cents: 835,
    date: '2026-12-18',
    description: 'Peaje AP-7 Maresme',
    status: 'pending',
    agoHours: 5,
    tickets: [
      {
        merchant: 'Autopistes Costa Nord',
        address: 'Barrera Mataró · AP-7',
        date: '2026-12-18',
        time: '08:21',
        lines: [['Peaje clase 3', 8.35]],
        payment: 'Efectivo',
        number: 'P-880214',
      },
    ],
  },
  {
    ...marta,
    serviceRef: 'TB-0249',
    vehicleId: 'flota-03',
    category: 'parking',
    cents: 1200,
    date: '2026-12-20',
    description: 'Aparcamiento autocar en Manresa',
    status: 'pending',
    agoHours: 3,
    tickets: [
      {
        merchant: 'Pàrquing Plaça Major',
        address: 'Plaça Major 2 · Manresa',
        date: '2026-12-20',
        time: '12:05',
        lines: [['Estancia 4 h', 12]],
        payment: 'Tarjeta ****0937',
        number: 'A-31207',
      },
    ],
  },
  {
    ...marta,
    serviceRef: 'TB-0249',
    vehicleId: 'flota-03',
    category: 'meals',
    cents: 1450,
    date: '2026-12-20',
    description: 'Menú del conductor',
    status: 'rejected',
    rejectionReason: 'El ticket no detalla el consumo. Adjunta la factura simplificada.',
    reviewedBy: 'Alicia Moreno',
    agoHours: 26,
    tickets: [
      {
        merchant: 'Bar Restaurant El Cim',
        address: 'Av. Catalunya 8 · Manresa',
        date: '2026-12-20',
        time: '14:12',
        lines: [['Menú del día', 14.5]],
        payment: 'Efectivo',
        number: '000912',
      },
    ],
  },
  {
    ...luis,
    serviceRef: 'TB-0248',
    vehicleId: 'flota-04',
    category: 'fuel',
    cents: 4890,
    date: '2026-12-20',
    description: 'Combustible minibús',
    status: 'pending',
    agoHours: 2,
    tickets: [
      {
        merchant: 'Gasolinera Vall del Ges',
        address: 'Ctra. C-17 km 62 · Vic',
        date: '2026-12-20',
        time: '16:30',
        lines: [['Diésel 32,6 L x 1,50', 48.9]],
        payment: 'Tarjeta flota ****7710',
        number: '0099-4521',
      },
    ],
  },
  {
    ...luis,
    serviceRef: 'TB-0248',
    vehicleId: 'flota-04',
    category: 'tolls',
    cents: 510,
    date: '2026-12-20',
    description: 'Peaje C-32',
    status: 'approved',
    reviewedBy: 'Alicia Moreno',
    agoHours: 30,
    tickets: [
      {
        merchant: 'Autopistes Costa Nord',
        address: 'Barrera Montgat · C-32',
        date: '2026-12-20',
        time: '09:02',
        lines: [['Peaje clase 2', 5.1]],
        payment: 'Tarjeta ****0937',
        number: 'P-771930',
      },
    ],
  },
  {
    ...luis,
    serviceRef: 'TB-0242',
    vehicleId: 'flota-02',
    category: 'parking',
    cents: 900,
    date: '2026-12-22',
    description: 'Aparcamiento durante el evento',
    status: 'pending',
    agoHours: 8,
    tickets: [
      {
        merchant: 'Pàrquing Estació Sud',
        address: 'C. de la Estació 21',
        date: '2026-12-22',
        time: '10:40',
        lines: [['Tarifa día', 9]],
        payment: 'Efectivo',
        number: 'E-55102',
      },
      {
        merchant: 'Pàrquing Estació Sud',
        address: 'C. de la Estació 21',
        date: '2026-12-22',
        time: '10:41',
        lines: [['Justificante de pago', 9]],
        payment: 'Efectivo',
        number: 'E-55102-B',
      },
    ],
  },
  {
    ...luis,
    serviceRef: 'TB-0242',
    vehicleId: 'flota-02',
    category: 'other',
    cents: 2370,
    date: '2026-12-22',
    description: 'Lavado exterior del autocar',
    status: 'approved',
    reviewedBy: 'Alicia Moreno',
    agoHours: 50,
    tickets: [
      {
        merchant: 'Rentat Autocar Express',
        address: 'Polígon Sud, nave 6',
        date: '2026-12-22',
        time: '18:15',
        lines: [['Lavado autocar', 23.7]],
        payment: 'Tarjeta ****7710',
        number: 'RL-2210',
      },
    ],
  },
]

export const createSampleExpenses = (now: number): Expense[] =>
  seeds.map(({ agoHours, tickets, ...seed }, index) => {
    const id = 'gasto-demo-' + String(index + 1).padStart(2, '0')
    return {
      ...seed,
      id,
      demo: true,
      createdAt: now - agoHours * HOUR,
      ...(seed.status === 'pending' ? {} : { reviewedAt: now - (agoHours - 1) * HOUR }),
      receipts: tickets.map((ticket, n) => demoReceipt(id + '-' + (n + 1), ticket)),
    }
  })

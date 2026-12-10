import { invoiceRows } from './invoice-export'
import { invoiceOptions, type InvoiceKind, type Service } from './operations'

export const billingTabs = ['facturas', 'servicios'] as const
const invoiceKeys = [
  'id',
  'kind',
  'customer',
  'reference',
  'serviceDate',
  'route',
  'cents',
] as const
const serviceKeys = ['service', 'route', 'status', 'total'] as const
const invoiceKinds = ['single', 'deposit', 'balance'] as const
const billingStatuses = ['pending', 'invoiced'] as const

export type BillingTab = (typeof billingTabs)[number]
export type BillingStatus = (typeof billingStatuses)[number]
export type InvoiceKey = (typeof invoiceKeys)[number]
export type ServiceKey = (typeof serviceKeys)[number]

type SortDirection = 'asc' | 'desc'
type Sort<T extends string> = `${T}:${SortDirection}`

export type BillingSearch = {
  ref?: string
  doc?: string
  q?: string
  fecha?: string
  tab?: BillingTab
  tipo?: InvoiceKind
  estado?: BillingStatus
  ordenFacturas?: Sort<InvoiceKey>
  ordenServicios?: Sort<ServiceKey>
  paginaFacturas?: number
  paginaServicios?: number
}

function allowed<T extends string>(value: unknown, keys: readonly T[]): T | undefined {
  return typeof value === 'string' ? keys.find((key) => key === value) : undefined
}

function validSort<T extends string>(value: unknown, keys: readonly T[]): Sort<T> | undefined {
  if (typeof value !== 'string') return undefined
  return keys
    .flatMap((key): Sort<T>[] => [`${key}:asc`, `${key}:desc`])
    .find((item) => item === value)
}

function positivePage(value: unknown): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)))
    return undefined
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 ? page : undefined
}

const readText = (value: unknown, max: number) =>
  typeof value === 'string' ? value.slice(0, max) : undefined

export const validateBillingSearch = (input: Record<string, unknown>): BillingSearch => ({
  ref: readText(input.ref, 32),
  doc: readText(input.doc, 40),
  q: readText(input.q, 160),
  fecha:
    typeof input.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(input.fecha)
      ? input.fecha
      : undefined,
  tab: allowed(input.tab, billingTabs),
  tipo: allowed(input.tipo, invoiceKinds),
  estado: allowed(input.estado, billingStatuses),
  ordenFacturas: validSort(input.ordenFacturas, invoiceKeys),
  ordenServicios: validSort(input.ordenServicios, serviceKeys),
  paginaFacturas: positivePage(input.paginaFacturas),
  paginaServicios: positivePage(input.paginaServicios),
})

export const defaultInvoiceSort = 'serviceDate:asc'
export const defaultServiceSort = 'service:asc'

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true })
const normalized = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
const matches = (query: string | undefined, values: string[]) => {
  const searchable = normalized(values.join(' '))
  return (query?.trim().split(/\s+/).filter(Boolean) ?? []).every((word) =>
    searchable.includes(normalized(word)),
  )
}

export function changeBillingSort<T extends string>(current: string, key: T): Sort<T> {
  return `${key}:${current === `${key}:asc` ? 'desc' : 'asc'}`
}

function sortRows<T, Key extends string>(
  rows: T[],
  order: Sort<Key>,
  readers: Record<Key, (row: T) => string | number>,
  keyOf: (row: T) => string,
): T[] {
  const key = (Object.keys(readers) as Key[]).find((candidate) => order.startsWith(`${candidate}:`))
  if (!key) return rows
  const direction = order.endsWith(':desc') ? -1 : 1
  const read = readers[key]
  return [...rows].sort((a, b) => {
    const left = read(a)
    const right = read(b)
    const comparison =
      typeof left === 'number' && typeof right === 'number'
        ? left - right
        : collator.compare(String(left), String(right))
    return comparison * direction || collator.compare(keyOf(a), keyOf(b))
  })
}

export const billingStatus = (service: Service): BillingStatus =>
  invoiceOptions(service).length ? 'pending' : 'invoiced'

export function selectBillingResults(all: Service[], search: BillingSearch) {
  const published = all.filter((service) => service.stage === 'published')
  const dates = [...new Set(published.map((service) => service.trip.date))].sort()
  const dated = search.fecha
    ? published.filter((service) => service.trip.date === search.fecha)
    : published
  const invoices = invoiceRows(
    search.tipo
      ? dated.map((service) => ({
          ...service,
          invoices: service.invoices.filter((invoice) => invoice.kind === search.tipo),
        }))
      : dated,
  ).filter((r) => matches(search.q, [r.id, r.kind, r.customer, r.reference, r.route]))
  const services = dated.filter(
    (service) =>
      (!search.estado || billingStatus(service) === search.estado) &&
      matches(search.q, [
        service.reference,
        service.customer,
        service.trip.origin,
        service.trip.destination,
        ...service.invoices.map((i) => i.id),
      ]),
  )
  return {
    dates,
    invoices: sortRows(
      invoices,
      search.ordenFacturas ?? defaultInvoiceSort,
      {
        id: (r) => r.id,
        kind: (r) => r.kind,
        customer: (r) => r.customer,
        reference: (r) => r.reference,
        serviceDate: (r) => r.serviceDate,
        route: (r) => r.route,
        cents: (r) => r.cents,
      },
      (r) => r.id,
    ),
    services: sortRows(
      services,
      search.ordenServicios ?? defaultServiceSort,
      {
        service: (s) => s.customer,
        route: (s) => `${s.trip.origin} ${s.trip.destination}`,
        status: billingStatus,
        total: (s) => s.quoteCents ?? 0,
      },
      (s) => s.reference,
    ),
  }
}

export function billingPageSlice<T>(rows: readonly T[], requested = 1, pageSize = 10) {
  const count = rows.length
  const pageCount = Math.max(1, Math.ceil(count / pageSize))
  const page = Math.max(1, Math.min(requested, pageCount))
  const offset = (page - 1) * pageSize
  const last = Math.min(offset + pageSize, count)
  return {
    page,
    pageCount,
    first: count ? offset + 1 : 0,
    last,
    count,
    rows: rows.slice(offset, last),
  }
}

import type { Service } from './operations'

function normalize(value: string) {
  return value
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es')
}

export function customerOptions(services: readonly Pick<Service, 'customer'>[]) {
  const options = new Map<string, { id: string; label: string }>()
  for (const { customer } of services) {
    const id = normalize(customer)
    if (id && !options.has(id)) options.set(id, { id, label: customer.trim() })
  }
  return [...options.values()].sort((a, b) =>
    a.label.localeCompare(b.label, 'es', { numeric: true }),
  )
}

export function findCustomers(options: ReturnType<typeof customerOptions>, query: string) {
  const words = normalize(query).split(/\s+/u).filter(Boolean)
  const results = []
  for (const item of options) {
    if (words.every((word) => item.id.includes(word))) results.push(item)
    if (results.length === 30) break
  }
  return results
}

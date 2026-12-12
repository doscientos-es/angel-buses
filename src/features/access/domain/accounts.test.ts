import { describe, expect, it } from 'vitest'

import { accounts, canOpen, driverAccount } from './accounts'

const account = (id: string) => {
  const found = accounts.find((item) => item.id === id)
  if (!found) throw new Error('Cuenta no encontrada: ' + id)
  return found
}

describe('canOpen', () => {
  it('Oficina puede abrir el detalle de una solicitud', () => {
    expect(canOpen(account('office'), '/')).toBe(true)
    expect(canOpen(account('office'), '/solicitudes/TB-0261')).toBe(true)
    expect(canOpen(account('office'), '/solicitudes/TB-0261/otra')).toBe(false)
  })

  it('Tráfico y conductores no entran en solicitudes', () => {
    expect(canOpen(account('traffic'), '/solicitudes/TB-0261')).toBe(false)
    const driver = driverAccount({ id: 'd1', name: 'Marta Vidal' })
    expect(canOpen(driver, '/solicitudes/TB-0261')).toBe(false)
  })

  it('Administración entra en todo', () => {
    expect(canOpen(account('admin'), '/solicitudes/TB-0261')).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'

import { accounts, canOpen, driverAccount } from './accounts'

describe('access to clients', () => {
  it('allows administration and office but not traffic or drivers', () => {
    expect(canOpen(accounts[0]!, '/clientes')).toBe(true)
    expect(canOpen(accounts[1]!, '/clientes')).toBe(true)
    expect(canOpen(accounts[2]!, '/clientes')).toBe(false)
    expect(canOpen(driverAccount({ id: '1', name: 'Conductor' }), '/clientes')).toBe(false)
  })
})
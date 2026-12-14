import { describe, expect, it } from 'vitest'

import { customerOptions, findCustomers } from './customer-options'

describe('búsqueda de clientes anteriores', () => {
  it('evita nombres repetidos y encuentra distintas palabras sin acentos', () => {
    const options = customerOptions([
      { customer: 'Club Natació Mataró' },
      { customer: ' club natacio mataro ' },
      { customer: 'Escola Mataró' },
      { customer: ' ' },
    ])
    expect(options).toHaveLength(2)
    expect(findCustomers(options, 'mataro NATACIO').map(({ label }) => label)).toEqual([
      'Club Natació Mataró',
    ])
  })

  it('limita el listado abierto, pero busca también fuera de los primeros resultados', () => {
    const options = customerOptions([
      ...Array.from({ length: 60 }, (_, i) => ({ customer: 'Cliente ' + i })),
      { customer: 'Vil·la Pineda' },
    ])
    expect(findCustomers(options, '')).toHaveLength(30)
    expect(findCustomers(options, 'Pineda')).toHaveLength(1)
    expect(findCustomers(options, 'sin resultados')).toEqual([])
  })
})

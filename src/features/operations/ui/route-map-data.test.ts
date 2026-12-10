import { describe, expect, it } from 'vitest'

import { demoMapPoint, googleMapsDirections, routeMapCanLoad } from './route-map-data'

describe('route map preview', () => {
  it('only enables map requests in an online web build', () => {
    expect(routeMapCanLoad('file:', true)).toBe(false)
    expect(routeMapCanLoad('https:', false)).toBe(false)
    expect(routeMapCanLoad('https:', true)).toBe(true)
  })

  it('resolves known towns only, without geocoding user-entered addresses', () => {
    expect(demoMapPoint(' Mataró ')).toEqual([41.54, 2.44])
    expect(demoMapPoint('Avinguda de la Roca 24')).toBeUndefined()
  })

  it('opens driving directions, safely encoding both stops', () => {
    const url = new URL(googleMapsDirections('  Mataró & Estació ', 'Vic / Centre'))
    expect(url.origin).toBe('https://www.google.com')
    expect(url.pathname).toBe('/maps/dir/')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      api: '1',
      origin: 'Mataró & Estació',
      destination: 'Vic / Centre',
      travelmode: 'driving',
    })
  })
})

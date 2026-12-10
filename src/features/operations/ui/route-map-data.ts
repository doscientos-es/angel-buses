export type MapPoint = [number, number]
export type RouteData = { origin: MapPoint; destination: MapPoint; line: MapPoint[] }

const routes = new Map<string, Promise<RouteData>>()
function rateLimitedQueue() {
  let ready: Promise<void> = Promise.resolve()
  return function schedule<T>(action: () => Promise<T>) {
    const request = ready.then(action)
    ready = request
      .catch(() => undefined)
      .then(() => new Promise<void>((resolve) => setTimeout(resolve, 1_000)))
    return request
  }
}

const calculateRoute = rateLimitedQueue()

function memoRequest<T>(cache: Map<string, Promise<T>>, key: string, fetchValue: () => Promise<T>) {
  const cached = cache.get(key)
  if (cached) return cached
  const pending = fetchValue().catch((error: unknown) => {
    if (cache.get(key) === pending) cache.delete(key)
    throw error
  })
  if (cache.size >= 100) {
    const oldest = cache.keys().next()
    if (!oldest.done) cache.delete(oldest.value)
  }
  cache.set(key, pending)
  return pending
}

// Coarse town centres for the demonstration. Never submit entered addresses
// to the free routing service; the explicit Google Maps link uses the actual stops.
const townCentres = new Map<string, MapPoint>([
  ['badalona', [41.45, 2.25]],
  ['barcelona', [41.39, 2.17]],
  ['girona', [41.98, 2.82]],
  ['granollers', [41.61, 2.29]],
  ['la roca', [41.59, 2.33]],
  ['la roca del valles', [41.59, 2.33]],
  ['manresa', [41.73, 1.83]],
  ['mataro', [41.54, 2.44]],
  ['montserrat', [41.59, 1.84]],
  ['sabadell', [41.55, 2.11]],
  ['sant celoni', [41.69, 2.49]],
  ['sitges', [41.24, 1.81]],
  ['tarragona', [41.12, 1.25]],
  ['vic', [41.93, 2.26]],
])

export function demoMapPoint(place: string) {
  return townCentres.get(
    place
      .trim()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLocaleLowerCase('es'),
  )
}

export function googleMapsDirections(origin: string, destination: string) {
  const search = new URLSearchParams({
    api: '1',
    origin: origin.trim(),
    destination: destination.trim(),
    travelmode: 'driving',
  })
  return 'https://www.google.com/maps/dir/?' + search.toString()
}

export function routeMapCanLoad(protocol: string, online: boolean) {
  return online && (protocol === 'http:' || protocol === 'https:')
}

export async function loadRoute(originName: string, destinationName: string): Promise<RouteData> {
  const origin = demoMapPoint(originName)
  const destination = demoMapPoint(destinationName)
  if (!origin || !destination) throw new Error('Stops need exact map coordinates')
  const key = JSON.stringify([origin, destination])
  return memoRequest(routes, key, async () => {
    const points = [origin, destination].map(([lat, lon]) => [lon, lat].join(',')).join(';')
    const response = await calculateRoute(() =>
      fetch(
        'https://routing.openstreetmap.de/routed-car/route/v1/driving/' +
          points +
          '?overview=simplified&geometries=geojson',
        { signal: AbortSignal.timeout(5_000) },
      ),
    )
    if (!response.ok) throw new Error('Routing unavailable')
    const data = (await response.json()) as {
      routes?: { geometry?: { coordinates?: [number, number][] } }[]
    }
    const coordinates = data.routes?.[0]?.geometry?.coordinates
    if (!coordinates?.length) throw new Error('Route not found')
    return {
      origin,
      destination,
      line: coordinates.map(([longitude, latitude]) => [latitude, longitude]),
    }
  })
}

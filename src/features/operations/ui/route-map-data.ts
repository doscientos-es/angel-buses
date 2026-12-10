export type MapPoint = [number, number]
export type RouteData = { origin: MapPoint; destination: MapPoint; line: MapPoint[] }

const locations = new Map<string, Promise<MapPoint>>()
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

const geocode = rateLimitedQueue()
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

function locate(place: string) {
  return memoRequest(locations, place.toLocaleLowerCase('es'), () => {
    return geocode(async () => {
      const query = new URLSearchParams({ q: place, limit: '1', lang: 'es' })
      const response = await fetch('https://photon.komoot.io/api/?' + query, {
        signal: AbortSignal.timeout(5_000),
      })
      if (!response.ok) throw new Error('Geocoding unavailable')
      const data = (await response.json()) as {
        features?: { geometry?: { coordinates?: [number, number] } }[]
      }
      const coordinates = data.features?.[0]?.geometry?.coordinates
      if (!coordinates) throw new Error('Stop not found')
      return [coordinates[1], coordinates[0]] as MapPoint
    })
  })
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

export function loadRoute(originName: string, destinationName: string): Promise<RouteData> {
  const originQuery = originName.trim()
  const destinationQuery = destinationName.trim()
  const key = JSON.stringify([originQuery, destinationQuery])
  return memoRequest(routes, key, async () => {
    const [origin, destination] = await Promise.all([locate(originQuery), locate(destinationQuery)])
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

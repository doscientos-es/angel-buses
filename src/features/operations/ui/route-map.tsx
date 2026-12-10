import { Button } from '@doscientos/ui'
import { AlertCircle, LoaderCircle, MapPinned } from 'lucide-react'
import { createElement, useEffect, useState } from 'react'
import type { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'

import type { Trip } from '../domain/operations'

import 'leaflet/dist/leaflet.css'

type Point = [number, number]
type RouteData = { origin: Point; destination: Point; line: Point[] }
type MapParts = Pick<
  {
    MapContainer: typeof MapContainer
    TileLayer: typeof TileLayer
    CircleMarker: typeof CircleMarker
    Popup: typeof Popup
    Polyline: typeof Polyline
    useMap: typeof useMap
  },
  'MapContainer' | 'TileLayer' | 'CircleMarker' | 'Popup' | 'Polyline' | 'useMap'
>

async function locate(place: string): Promise<Point> {
  const query = new URLSearchParams({ q: place, limit: '1', lang: 'es' })
  const response = await fetch(`https://photon.komoot.io/api/?${query}`)
  if (!response.ok) throw new Error('No se pudo localizar el origen o destino.')
  const data = (await response.json()) as {
    features?: { geometry?: { coordinates?: [number, number] } }[]
  }
  const coordinates = data.features?.[0]?.geometry?.coordinates
  if (!coordinates) throw new Error(`No encontramos en el mapa: ${place}.`)
  return [coordinates[1], coordinates[0]]
}

async function loadRoute(originName: string, destinationName: string): Promise<RouteData> {
  const origin = await locate(originName)
  await new Promise((resolve) => window.setTimeout(resolve, 1000))
  const destination = await locate(destinationName)
  const points = `${origin[1]},${origin[0]};${destination[1]},${destination[0]}`
  const response = await fetch(
    `https://router.project-osrm.org/route/v1/driving/${points}?overview=full&geometries=geojson`,
  )
  if (!response.ok) throw new Error('El servicio de rutas no está disponible ahora mismo.')
  const data = (await response.json()) as {
    routes?: { geometry?: { coordinates?: [number, number][] } }[]
  }
  const coordinates = data.routes?.[0]?.geometry?.coordinates
  if (!coordinates?.length) throw new Error('No encontramos una ruta en coche entre estos puntos.')
  return {
    origin,
    destination,
    line: coordinates.map(([longitude, latitude]) => [latitude, longitude]),
  }
}

export function RouteMap({ trip }: { trip: Trip }) {
  const [route, setRoute] = useState<RouteData>()
  const [parts, setParts] = useState<MapParts>()
  const [error, setError] = useState('')
  const originName = trip.origin
  const destinationName = trip.destination

  useEffect(() => {
    let active = true
    async function initialize() {
      try {
        const [loadedRoute, leaflet] = await Promise.all([
          loadRoute(originName, destinationName),
          import('react-leaflet'),
        ])
        if (active) {
          setRoute(loadedRoute)
          setParts(leaflet as unknown as MapParts)
        }
      } catch (cause) {
        if (active)
          setError(cause instanceof Error ? cause.message : 'No se pudo cargar el mapa de ruta.')
      }
    }
    void initialize()
    return () => {
      active = false
    }
  }, [originName, destinationName])

  if (error)
    return (
      <div className="text-muted-foreground bg-muted/60 flex min-h-28 items-center gap-2 rounded-lg p-3 text-xs">
        <AlertCircle size={16} aria-hidden="true" /> {error}
      </div>
    )
  if (!route || !parts)
    return (
      <div className="text-muted-foreground bg-muted/60 flex min-h-64 items-center justify-center gap-2 rounded-xl text-sm">
        <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> Preparando mapa y
        ruta…
      </div>
    )

  const FitBounds = () => {
    const map = parts.useMap()
    useEffect(() => {
      map.fitBounds([route.origin, route.destination], { padding: [36, 36] })
    }, [map])
    return null
  }
  const center: Point = [
    (route.origin[0] + route.destination[0]) / 2,
    (route.origin[1] + route.destination[1]) / 2,
  ]
  return createElement(
    parts.MapContainer,
    {
      center,
      zoom: 8,
      scrollWheelZoom: false,
      className: 'h-64 w-full rounded-xl sm:h-80',
      zoomControl: true,
    },
    createElement(parts.TileLayer, {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }),
    createElement(parts.Polyline, {
      positions: route.line,
      pathOptions: {
        color: '#ffffff',
        weight: 9,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round',
      },
    }),
    createElement(parts.Polyline, {
      positions: route.line,
      pathOptions: {
        color: '#343d9a',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      },
    }),
    createElement(
      parts.CircleMarker,
      {
        center: route.origin,
        radius: 8,
        pathOptions: { color: '#fff', weight: 3, fillColor: '#343d9a', fillOpacity: 1 },
      },
      createElement(parts.Popup, null, `Origen · ${trip.origin}`),
    ),
    createElement(
      parts.CircleMarker,
      {
        center: route.destination,
        radius: 8,
        pathOptions: { color: '#fff', weight: 3, fillColor: '#d34f45', fillOpacity: 1 },
      },
      createElement(parts.Popup, null, `Destino · ${trip.destination}`),
    ),
    createElement(FitBounds),
  )
}

export function RouteMapToggle({ trip }: { trip: Trip }) {
  const [open, setOpen] = useState(false)
  if (!trip.origin.trim() || !trip.destination.trim()) return null
  return (
    <section className="grid gap-2" aria-label="Mapa de la ruta">
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="w-full"
      >
        <MapPinned size={16} aria-hidden="true" /> {open ? 'Ocultar mapa' : 'Ver mapa de ruta'}
      </Button>
      {open ? <RouteMap trip={trip} /> : null}
    </section>
  )
}

import { CircleMarker, MapContainer, Polyline, TileLayer } from 'react-leaflet'

import type { RouteData } from './route-map-data'

export function RouteMap({ route }: { route: RouteData }) {
  return (
    <MapContainer
      bounds={route.line}
      boundsOptions={{ padding: [24, 20], maxZoom: 15 }}
      className="h-full w-full"
      zoomControl={false}
      scrollWheelZoom={false}
      dragging={false}
      touchZoom={false}
      doubleClickZoom={false}
      boxZoom={false}
      keyboard={false}
      attributionControl
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution={
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://www.openstreetmap.org/fixthemap">Corregir mapa</a>'
        }
        maxZoom={19}
      />
      <Polyline positions={route.line} pathOptions={{ color: 'var(--background)', weight: 7 }} />
      <Polyline positions={route.line} pathOptions={{ color: 'var(--primary)', weight: 4 }} />
      <CircleMarker
        center={route.origin}
        radius={4}
        pathOptions={{ color: 'var(--primary)', fillColor: 'var(--background)', fillOpacity: 1 }}
      />
      <CircleMarker
        center={route.destination}
        radius={5}
        pathOptions={{ color: 'var(--background)', fillColor: 'var(--primary)', fillOpacity: 1 }}
      />
    </MapContainer>
  )
}

import { ArrowUpRight, Circle, MapPin } from 'lucide-react'
import { useEffect, useRef, useState, type ComponentType } from 'react'

import type { Trip } from '../domain/operations'
import { googleMapsDirections, loadRoute, routeMapCanLoad, type RouteData } from './route-map-data'

type PreviewState =
  | { kind: 'waiting' | 'loading' | 'unavailable' | 'offline' }
  | { kind: 'ready'; route: RouteData; Map: ComponentType<{ route: RouteData }> }

export function RouteMapPreview({ trip }: { trip: Trip }) {
  const origin = trip.origin.trim()
  const destination = trip.destination.trim()
  if (!origin || !destination) return null

  return (
    <RoutePreview
      key={JSON.stringify([origin, destination])}
      origin={origin}
      destination={destination}
    />
  )
}

function RoutePreview({ origin, destination }: { origin: string; destination: string }) {
  const region = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<PreviewState>(() => ({
    kind:
      typeof window !== 'undefined' && !routeMapCanLoad(window.location.protocol, navigator.onLine)
        ? 'offline'
        : 'waiting',
  }))

  useEffect(() => {
    if (!routeMapCanLoad(window.location.protocol, navigator.onLine)) return

    let mounted = true
    function load() {
      setPreview({ kind: 'loading' })
      void Promise.all([loadRoute(origin, destination), import('./route-map')])
        .then(([route, { RouteMap }]) => {
          if (mounted) setPreview({ kind: 'ready', route, Map: RouteMap })
        })
        .catch(() => {
          if (mounted) setPreview({ kind: 'unavailable' })
        })
    }

    const target = region.current
    let observer: IntersectionObserver | undefined
    if (target && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer?.disconnect()
          load()
        },
        { threshold: 0.1 },
      )
      observer.observe(target)
    } else load()
    return () => {
      mounted = false
      observer?.disconnect()
    }
  }, [origin, destination])

  const message =
    preview.kind === 'loading'
      ? 'Cargando mapa…'
      : preview.kind === 'offline'
        ? 'Mapa no disponible sin conexión'
        : preview.kind === 'unavailable'
          ? 'Mapa no disponible'
          : ''

  return (
    <figure
      className="border-border bg-muted/30 min-w-0 overflow-hidden rounded-lg border"
      aria-label="Vista previa del trayecto"
    >
      <div ref={region} className="relative isolate h-32 sm:h-36">
        {preview.kind === 'ready' ? (
          <preview.Map route={preview.route} />
        ) : (
          <div className="bg-muted/45 flex h-full flex-col justify-center gap-2 px-4">
            <ol
              aria-label="Paradas"
              className="before:border-primary/40 relative grid gap-2 text-xs before:absolute before:top-3 before:bottom-3 before:left-[5px] before:border-l before:border-dashed"
            >
              <li className="relative flex min-w-0 items-center gap-2 font-semibold">
                <Circle size={12} className="text-primary shrink-0" aria-hidden="true" />
                <span className="truncate" title={origin}>
                  {origin}
                </span>
              </li>
              <li className="relative flex min-w-0 items-center gap-2 font-semibold">
                <MapPin size={12} className="text-primary shrink-0" aria-hidden="true" />
                <span className="truncate" title={destination}>
                  {destination}
                </span>
              </li>
            </ol>
            <output className="text-muted-foreground min-h-4 text-xs">{message}</output>
          </div>
        )}
      </div>
      <figcaption className="border-border bg-background flex items-center justify-between gap-2 border-t px-2">
        <span className="text-muted-foreground pl-2 text-xs">Ruta orientativa</span>
        <a
          href={googleMapsDirections(origin, destination)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir trayecto en Google Maps (nueva pestaña)"
          className="text-muted-foreground hover:text-primary focus-visible:ring-ring inline-flex min-h-10 items-center gap-1.5 rounded px-2 text-xs font-medium focus-visible:ring-2"
        >
          Google Maps <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </figcaption>
    </figure>
  )
}

/**
 * Latencia simulada: en producción guardar en servidor o llamar a la IA tarda. La demo lo
 * imita para que los estados de carga y los botones deshabilitados se vean como serán.
 */
const profiles = {
  /** Guardar o cambiar de estado en el servidor. */
  server: [120, 260],
  /** Extracción de datos con IA: lo justo para que se note que "piensa". */
  ai: [750, 1150],
} as const

export type LatencyKind = keyof typeof profiles

const instant = typeof import.meta.env === 'object' && import.meta.env.MODE === 'test'

export function simulateLatency(kind: LatencyKind): Promise<void> {
  if (instant) return Promise.resolve()
  const [min, max] = profiles[kind]
  return new Promise((resolve) => window.setTimeout(resolve, min + Math.random() * (max - min)))
}

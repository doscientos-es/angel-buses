import { Button, Dialog } from '@doscientos/ui'
import { QrCode } from 'lucide-react'
import { useState } from 'react'

/**
 * QR provisional: el mismo para todos los servicios hasta que exista uno real por servicio.
 * Codifica `TORRESBUS-DEMO-SERVICIO-0001` (QR versión 2, corrección M), precalculado para no
 * añadir dependencias a la demo offline.
 */
export const DEMO_QR_VALUE = 'TORRESBUS-DEMO-SERVICIO-0001'

const DEMO_QR_ROWS = [
  '#######.#...###...#######',
  '#.....#..#...##...#.....#',
  '#.###.#..#.....##.#.###.#',
  '#.###.#.#.###...#.#.###.#',
  '#.###.#.####.##...#.###.#',
  '#.....#.###..##.#.#.....#',
  '#######.#.#.#.#.#.#######',
  '........#..##...#........',
  '#...#.###.###.#..#####..#',
  '#####....#.#.###.##..#.#.',
  '#.#...##.####....########',
  '#..#....#..#....#.####...',
  '###.###..###.###...#..#..',
  '#.#.....#.#.#.#......#.##',
  '..##.#####.####.###.####.',
  '..#.#..#.#.#.#..##..##..#',
  '#####.##.##.##.#######..#',
  '........##...##.#...#..##',
  '#######.#.#....##.#.###..',
  '#.....#.....#.###...#.###',
  '#.###.#.####.##.#####.##.',
  '#.###.#...#.#..##..####.#',
  '#.###.#..#.#####.###..##.',
  '#.....#....#.#..####.####',
  '#######.#.#.##...##.##..#',
]

const QUIET = 2
const SIZE = DEMO_QR_ROWS.length + QUIET * 2

const QR_PATH = DEMO_QR_ROWS.flatMap((row, y) =>
  [...row.matchAll(/#+/g)].map(
    (run) => `M${(run.index ?? 0) + QUIET} ${y + QUIET}h${run[0].length}v1h-${run[0].length}z`,
  ),
).join('')

export function QrImage({ label, className }: { label: string; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={SIZE} height={SIZE} fill="#fff" />
      <path d={QR_PATH} fill="#000" />
    </svg>
  )
}

export function ServiceQrButton({
  reference,
  className = 'text-primary hover:bg-muted focus-visible:ring-ring -ml-2 inline-flex min-h-10 items-center gap-1.5 self-start rounded px-2 text-xs font-semibold focus-visible:ring-2',
}: {
  reference: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <QrCode size={15} aria-hidden="true" /> Ver QR
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={'QR del servicio ' + reference}>
        <div className="grid justify-items-center gap-3">
          <QrImage
            label={'Código QR del servicio ' + reference}
            className="border-border aspect-square w-full max-w-72 rounded-lg border"
          />
          <p className="text-muted-foreground text-center text-xs">
            Muestra este código al subir los viajeros.
          </p>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cerrar
          </Button>
        </div>
      </Dialog>
    </>
  )
}

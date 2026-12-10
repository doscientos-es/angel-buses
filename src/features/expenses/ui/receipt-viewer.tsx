import { Button, Dialog } from '@doscientos/ui'
import { ChevronLeft, ChevronRight, Download, ImageOff } from 'lucide-react'

import type { Receipt } from '../domain/expenses'
import { downloadReceipt } from '../infrastructure/receipt-images'

const sizes = { sm: 'size-11', md: 'size-14' } as const

/** Miniaturas pulsables. Con `onOpen` abren el visor a tamaño completo. */
export function ReceiptThumbs({
  receipts,
  size = 'md',
  onOpen,
}: {
  receipts: Receipt[]
  size?: keyof typeof sizes
  onOpen?: (index: number) => void
}) {
  if (!receipts.length)
    return (
      <span
        className={
          sizes[size] +
          ' bg-muted text-muted-foreground grid shrink-0 place-items-center rounded-md border border-dashed'
        }
        title="Sin justificante"
      >
        <ImageOff size={16} aria-label="Sin justificante" />
      </span>
    )
  return (
    <ul className="flex min-w-0 flex-wrap gap-1.5" aria-label="Justificantes">
      {receipts.map((receipt, index) => (
        <li key={receipt.id}>
          <button
            type="button"
            disabled={!onOpen}
            onClick={() => onOpen?.(index)}
            aria-label={'Ver justificante ' + (index + 1) + ' de ' + receipts.length}
            className={
              sizes[size] +
              ' border-border bg-muted block shrink-0 overflow-hidden rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 enabled:cursor-pointer enabled:hover:ring-2 enabled:hover:ring-[var(--primary)]'
            }
          >
            <img src={receipt.dataUrl} alt="" className="size-full object-cover" loading="lazy" />
          </button>
        </li>
      ))}
    </ul>
  )
}

export function ReceiptViewer({
  receipts,
  index,
  onIndex,
  onClose,
}: {
  receipts: Receipt[]
  /** `null` = cerrado. */
  index: number | null
  onIndex: (index: number) => void
  onClose: () => void
}) {
  const receipt = index === null ? undefined : receipts[index]
  return (
    <Dialog
      open={Boolean(receipt)}
      onOpenChange={(open) => !open && onClose()}
      title={
        receipt ? 'Justificante ' + ((index ?? 0) + 1) + ' de ' + receipts.length : 'Justificante'
      }
      size="lg"
    >
      {receipt && index !== null ? (
        <div className="grid gap-3">
          <div className="bg-muted flex max-h-[68dvh] justify-center overflow-auto rounded-lg">
            <img
              src={receipt.dataUrl}
              alt={'Justificante ' + (index + 1) + ': ' + receipt.name}
              className="h-auto max-h-[68dvh] w-auto max-w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground min-w-0 truncate text-xs">{receipt.name}</p>
            <div className="flex items-center gap-2">
              {receipts.length > 1 ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Justificante anterior"
                    isDisabled={index === 0}
                    onPress={() => onIndex(index - 1)}
                  >
                    <ChevronLeft size={15} aria-hidden="true" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Justificante siguiente"
                    isDisabled={index === receipts.length - 1}
                    onPress={() => onIndex(index + 1)}
                  >
                    <ChevronRight size={15} aria-hidden="true" />
                  </Button>
                </>
              ) : null}
              <Button size="sm" onPress={() => downloadReceipt(receipt)}>
                <Download size={15} aria-hidden="true" /> Descargar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Dialog>
  )
}

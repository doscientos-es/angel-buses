import type { Receipt } from '../domain/expenses'

const MAX_SIDE = 1280
const QUALITY = 0.72

function load(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(
        new Error('No se pudo leer "' + file.name + '". Prueba con otra fotografía (JPG o PNG).'),
      )
    }
    image.src = url
  })
}

/** Reduce la fotografía (lado máximo y calidad) para que quepa en el almacenamiento local. */
export async function receiptFromFile(file: File): Promise<Receipt> {
  if (!file.type.startsWith('image/')) throw new Error('"' + file.name + '" no es una imagen.')
  const image = await load(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador no puede procesar fotografías.')
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const base = file.name.replace(/\.[^.]+$/u, '') || 'justificante'
  return {
    id: crypto.randomUUID(),
    name: base + '.jpg',
    mimeType: 'image/jpeg',
    dataUrl: canvas.toDataURL('image/jpeg', QUALITY),
  }
}

export function downloadReceipt(receipt: Receipt) {
  const anchor = document.createElement('a')
  anchor.href = receipt.dataUrl
  anchor.download = receipt.name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
}

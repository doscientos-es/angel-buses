import type { Receipt } from '../domain/expenses'

type Ticket = {
  merchant: string
  address: string
  date: string
  time: string
  lines: [label: string, euros: number][]
  payment: string
  number: string
}

const esc = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const eur = (value: number) => value.toFixed(2).replace('.', ',')
const day = (iso: string) => iso.split('-').reverse().join('/')
const W = 320
const LH = 19

/** Ticket ficticio en SVG (sin ficheros externos, funciona sin conexión y se puede descargar). */
function ticketSvg(t: Ticket) {
  const total = t.lines.reduce((sum, [, value]) => sum + value, 0)
  const rows: string[] = []
  let y = 40
  const text = (
    value: string,
    opts: { x?: number; anchor?: string; bold?: boolean; size?: number } = {},
  ) =>
    rows.push(
      `<text x="${opts.x ?? 24}" y="${y}" text-anchor="${opts.anchor ?? 'start'}" font-size="${opts.size ?? 12}" font-weight="${opts.bold ? 700 : 400}">${esc(value)}</text>`,
    )
  const rule = () => {
    rows.push(
      `<line x1="24" x2="${W - 24}" y1="${y - 5}" y2="${y - 5}" stroke="#9a9a9a" stroke-dasharray="3 3"/>`,
    )
    y += 8
  }
  text(t.merchant.toUpperCase(), { x: W / 2, anchor: 'middle', bold: true, size: 14 })
  y += LH
  text(t.address, { x: W / 2, anchor: 'middle', size: 10 })
  y += LH + 2
  rule()
  text(`${day(t.date)}  ${t.time}`)
  text(`Nº ${t.number}`, { x: W - 24, anchor: 'end' })
  y += LH
  rule()
  for (const [label, value] of t.lines) {
    text(label)
    text(eur(value) + ' €', { x: W - 24, anchor: 'end' })
    y += LH
  }
  rule()
  text('TOTAL', { bold: true, size: 14 })
  text(eur(total) + ' €', { x: W - 24, anchor: 'end', bold: true, size: 14 })
  y += LH + 4
  text('Pago: ' + t.payment, { size: 11 })
  y += LH
  text('Gracias por su visita', { x: W / 2, anchor: 'middle', size: 11 })
  y += LH + 6
  const height = y + 28
  const teeth = Array.from({ length: 17 }, (_, i) => `${i * 20},${height - (i % 2 ? 0 : 8)}`).join(
    ' ',
  )
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W + 40} ${height + 24}" width="${W + 40}" height="${height + 24}">` +
    `<rect width="100%" height="100%" fill="#d9d6cd"/>` +
    `<g transform="translate(20 12)"><polygon points="0,0 ${W},0 ${W},${height - 4} ${teeth.split(' ').reverse().join(' ')} 0,${height - 4}" fill="#fbfaf6" stroke="#cfcbbf"/>` +
    `<g font-family="'Courier New', Courier, monospace" fill="#2b2b2b">${rows.join('')}</g>` +
    `<g transform="rotate(-14 ${W / 2} ${height / 2})" font-family="Arial, sans-serif" font-weight="700" fill="none" stroke="#b3303f" opacity=".75">` +
    `<rect x="${W / 2 - 92}" y="${height / 2 - 20}" width="184" height="40" rx="4" stroke-width="3"/>` +
    `<text x="${W / 2}" y="${height / 2 - 2}" text-anchor="middle" font-size="14" fill="#b3303f" stroke="none">TICKET DE DEMO</text>` +
    `<text x="${W / 2}" y="${height / 2 + 13}" text-anchor="middle" font-size="9" fill="#b3303f" stroke="none">DATOS FICTICIOS · SIN VALIDEZ</text></g></g></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export function demoReceipt(id: string, ticket: Ticket): Receipt {
  return {
    id,
    name: 'ticket-demo-' + ticket.number + '.svg',
    mimeType: 'image/svg+xml',
    dataUrl: ticketSvg(ticket),
  }
}

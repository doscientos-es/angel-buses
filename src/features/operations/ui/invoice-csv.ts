import { invoicesCsv, type InvoiceRow } from '../domain/invoice-export'

export function downloadInvoiceCsv(rows: InvoiceRow[], filename: string) {
  const text = invoicesCsv(rows)
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

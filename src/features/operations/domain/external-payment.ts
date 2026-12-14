export const paymentMethods = [
  { id: 'bank-transfer', label: 'Transferencia bancaria' },
  { id: 'card', label: 'Tarjeta' },
  { id: 'cash', label: 'Efectivo' },
  { id: 'bizum', label: 'Bizum' },
  { id: 'other', label: 'Otro' },
] as const

export type PaymentMethod = (typeof paymentMethods)[number]['id']
export type ExternalPayment = { cents: number; method: PaymentMethod; recordedAt: number }
export const defaultPaymentMethod: PaymentMethod = 'bank-transfer'

export function paymentMethodOption(value: unknown) {
  return paymentMethods.find(({ id }) => id === value)
}

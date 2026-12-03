const bolivianos = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

export function investmentCost(value?: string | null): string {
  if (value == null) return 'N/D'
  const [whole, decimals = ''] = value.split('.')
  if (!whole || !/^\d+$/.test(whole) || !/^\d{0,2}$/.test(decimals)) return 'N/D'
  return bolivianos.format(BigInt(whole)) + ',' + decimals.padEnd(2, '0')
}

export function publicQueryInteger(value: unknown): number | undefined {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return
  const number = Number(value)
  return Number.isSafeInteger(number) ? number : undefined
}

const otherInstitutionColors = ['#645489', '#45664f', '#9d5551', '#14786e', '#29476e']

export function investmentInstitutionColor(code?: string | null, id?: number | null): string {
  const normalized = code?.toUpperCase()
  if (normalized === 'GADLP') return '#886f38'
  if (normalized === 'ABC') return '#426785'
  return otherInstitutionColors[(id ?? 0) % otherInstitutionColors.length] ?? '#645489'
}

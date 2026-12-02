const publishedDate = new Intl.DateTimeFormat('es-BO', {
  dateStyle: 'long',
  timeZone: 'America/La_Paz',
})

export function municipalPublicationDate(value?: string | null) {
  const date = Date.parse(value ?? '')
  return Number.isFinite(date) ? publishedDate.format(date) : ''
}

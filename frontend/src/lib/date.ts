const MOSCOW = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: '2-digit',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

const MOSCOW_DAY = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const MOSCOW_HM = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatMoscow(iso: string): string {
  return MOSCOW.format(new Date(iso))
}

/** «суббота, 28 марта» */
export function moscowDayLabel(iso: string): string {
  return MOSCOW_DAY.format(new Date(iso))
}

/** «09:00» */
export function moscowHM(iso: string): string {
  return MOSCOW_HM.format(new Date(iso))
}

/** «09:00 - 09:30» */
export function slotRange(startsAt: string, durationMinutes: number): string {
  const end = new Date(Date.parse(startsAt) + durationMinutes * 60 * 1000)
  return `${moscowHM(startsAt)} - ${moscowHM(end.toISOString())}`
}

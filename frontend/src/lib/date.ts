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

const MOSCOW_KEY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const DAY_LABEL = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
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

/** «2026-12-05» — календарный день по Москве. */
export function moscowDayKey(value: Date | string): string {
  return MOSCOW_KEY.format(typeof value === 'string' ? new Date(value) : value)
}

/** Локальная полночь календарной даты по Москве. */
export function moscowDateAsLocal(value: Date): Date {
  return new Date(`${moscowDayKey(value)}T00:00:00`)
}

/** «2026-12-05» для локальной даты календаря. */
export function calendarDayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** «суббота, 5 декабря» для локальной даты календаря. */
export function calendarDayLabel(date: Date): string {
  return DAY_LABEL.format(date)
}

/** «09:00 - 09:30» */
export function slotRange(startsAt: string, durationMinutes: number): string {
  const end = new Date(Date.parse(startsAt) + durationMinutes * 60 * 1000)
  return slotSpan(startsAt, end.toISOString())
}

/** «09:00 - 09:30» по известным началу и концу встречи. */
export function slotSpan(startsAt: string, endsAt: string): string {
  return `${moscowHM(startsAt)} - ${moscowHM(endsAt)}`
}

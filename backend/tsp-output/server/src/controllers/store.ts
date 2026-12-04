import { createHash, randomUUID } from 'node:crypto'
import type {
  Error,
  Meeting,
  MeetingType,
  MeetingTypeInput,
  Slot,
} from '../generated/models/all/booking-service.js'

export type MeetingTypeRecord = MeetingType
export type MeetingRecord = Meeting

export interface Store {
  meetingTypes: MeetingTypeRecord[]
  meetings: MeetingRecord[]
}

export function createStore(): Store {
  return { meetingTypes: [], meetings: [] }
}

const MOSCOW_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const MOSCOW_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export const WORKING_DAY_START_MINUTES = 9 * 60
export const WORKING_DAY_END_MINUTES = 18 * 60
export const SLOT_STEP_MINUTES = 15
export const WINDOW_DAYS = 14

function moscowDay(ts: number): string {
  return MOSCOW_DATE.format(new Date(ts))
}

function moscowTime(ts: number): string {
  return MOSCOW_TIME.format(new Date(ts))
}

export function moscowMinutes(ts: number): number {
  const time = moscowTime(ts).split(':')
  return Number(time[0]) * 60 + Number(time[1])
}

function isoMoscow(ts: number): string {
  return new Date(ts + 3 * 60 * 60 * 1000).toISOString().replace('Z', '+03:00')
}

export function slotId(startsAt: number): string {
  // Детерминированный UUID: один и тот же слот получает одинаковый id в разных ответах.
  const digest = createHash('sha1')
    .update(new Date(startsAt).toISOString())
    .digest()
  digest[6] = (digest[6] & 0x0f) | 0x50
  digest[8] = (digest[8] & 0x3f) | 0x80
  const hex = digest.subarray(0, 16).toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

export function error(code: string, message: string): Error {
  return { code, message }
}

export function slotsWindow(
  store: Store,
  durationMinutes: number,
  fromDate?: string,
): Slot[] {
  const slots: Slot[] = []
  const today = moscowDay(Date.now())
  const todayTs = Date.parse(`${today}T00:00:00+03:00`)
  // Окно всегда привязано к сегодня: from лишь сдвигает видимый старт внутри него.
  let startDayIndex = 0
  if (fromDate) {
    const fromTs = Date.parse(`${fromDate}T00:00:00+03:00`)
    startDayIndex = Math.round((fromTs - todayTs) / (24 * 60 * 60 * 1000))
    startDayIndex = Math.max(0, Math.min(startDayIndex, WINDOW_DAYS - 1))
  }
  const now = Date.now()
  for (let day = startDayIndex; day < WINDOW_DAYS; day += 1) {
    for (
      let minutes = WORKING_DAY_START_MINUTES;
      minutes + durationMinutes <= WORKING_DAY_END_MINUTES;
      minutes += SLOT_STEP_MINUTES
    ) {
      const startsAt = todayTs + day * 24 * 60 * 60 * 1000 + minutes * 60 * 1000
      const endsAt = startsAt + durationMinutes * 60 * 1000
      slots.push({
        id: slotId(startsAt),
        startsAt: isoMoscow(startsAt),
        status: startsAt <= now || overlaps(store, startsAt, endsAt) ? 'busy' : 'free',
      })
    }
  }
  return slots
}

export function isAlignedStart(startsAt: string): boolean {
  const ts = Date.parse(startsAt)
  if (Number.isNaN(ts)) {
    return false
  }
  // Прошедшее время недоступно для записи.
  if (ts <= Date.now()) {
    return false
  }
  const time = moscowTime(ts).split(':')
  const minutes = Number(time[0]) * 60 + Number(time[1])
  if (
    minutes < WORKING_DAY_START_MINUTES ||
    minutes >= WORKING_DAY_END_MINUTES ||
    (minutes - WORKING_DAY_START_MINUTES) % SLOT_STEP_MINUTES !== 0
  ) {
    return false
  }
  const dayTs = Date.parse(`${moscowDay(ts)}T00:00:00+03:00`)
  const todayTs = Date.parse(`${moscowDay(Date.now())}T00:00:00+03:00`)
  const dayIndex = (dayTs - todayTs) / (24 * 60 * 60 * 1000)
  return dayIndex >= 0 && dayIndex < WINDOW_DAYS
}

export function isValidMoscowDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return false
  }
  const ts = Date.parse(`${day}T00:00:00+03:00`)
  return !Number.isNaN(ts) && moscowDay(ts) === day
}

export function overlaps(
  store: Store,
  startsAt: number,
  endsAt: number,
): boolean {
  return store.meetings.some(
    (m) => Date.parse(m.startsAt) < endsAt && Date.parse(m.endsAt) > startsAt,
  )
}

export function typeHasUpcomingMeetings(store: Store, typeId: string): boolean {
  const now = Date.now()
  return store.meetings.some(
    (m) => m.meetingTypeId === typeId && Date.parse(m.startsAt) >= now,
  )
}

export function createMeetingType(
  store: Store,
  input: MeetingTypeInput,
): MeetingTypeRecord {
  const record: MeetingTypeRecord = { id: randomUUID(), ...input }
  store.meetingTypes.push(record)
  return record
}

export function createMeeting(
  store: Store,
  input: {
    meetingTypeId: string
    startsAt: string
    guestName: string
  },
  durationMinutes: number,
): MeetingRecord {
  const startsAtTs = Date.parse(input.startsAt)
  const record: MeetingRecord = {
    id: randomUUID(),
    endsAt: isoMoscow(startsAtTs + durationMinutes * 60 * 1000),
    ...input,
  }
  store.meetings.push(record)
  return record
}

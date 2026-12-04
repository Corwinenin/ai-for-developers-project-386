import { randomUUID } from 'node:crypto'
import http from 'node:http'
import { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createBookingServiceRouter } from '../tsp-output/server/src/generated/http/router.js'
import { MeetingTypesImpl } from '../tsp-output/server/src/controllers/meeting-types.js'
import { MeetingsImpl } from '../tsp-output/server/src/controllers/meetings.js'
import { createStore, type Store } from '../tsp-output/server/src/controllers/store.js'

const MOSCOW = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  minute: '2-digit',
})

const MOSCOW_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function moscowIso(ts: number): string {
  return new Date(ts + 3 * 60 * 60 * 1000).toISOString().replace('Z', '+03:00')
}

async function isBusy(store: Store, startsAt: string): Promise<boolean> {
  return (
    store.meetings.find(
      (m) =>
        Date.parse(m.startsAt) < Date.parse(startsAt) + 1 &&
        Date.parse(m.endsAt) > Date.parse(startsAt),
    ) !== undefined
  )
}

describe('правила записи', () => {
  let store: Store
  let baseUrl: string
  let server: http.Server

  beforeAll(async () => {
    store = createStore()
    const router = createBookingServiceRouter(
      new MeetingTypesImpl(store),
      new MeetingsImpl(store),
    )
    server = http.createServer((req, res) => router.dispatch(req, res))
    await new Promise<void>((resolve) => {
      server.listen(0, () => resolve())
    })
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`
  })

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })

  async function post(path: string, body: unknown) {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    return { status: res.status, body: (await res.json()) as Record<string, unknown> }
  }

  async function slots(typeId: string, query = '') {
    const res = await fetch(`${baseUrl}/meeting-types/${typeId}/slots${query}`)
    return (await res.json()) as Array<{ id: string; startsAt: string; status: string }>
  }

  let typeId: string
  const hour = 60 * 60 * 1000

  beforeAll(async () => {
    const res = await post('/meeting-types', {
      name: 'Знакомство',
      description: 'Первичный звонок',
      durationMinutes: 30,
    })
    expect(res.status).toBe(201)
    typeId = res.body.id as string
  })

  it('отдаёт окно записи: 14 дней, 35 слотов в день для 30 минут, шаг 15 минут, конец до 18:00', async () => {
    const list = await slots(typeId)
    expect(list).toHaveLength(14 * 35)
    const days = new Set(list.map((s) => MOSCOW_DAY.format(new Date(Date.parse(s.startsAt)))))
    expect(days.size).toBe(14)
    const first = list[0]
    expect(MOSCOW.format(new Date(Date.parse(first.startsAt)))).toContain('09:00')
    const second = list[1]
    expect(Date.parse(second.startsAt) - Date.parse(first.startsAt)).toBe(15 * 60 * 1000)
    const last = list[list.length - 1]
    expect(MOSCOW.format(new Date(Date.parse(last.startsAt)))).toContain('17:30')
    const now = Date.now()
    expect(list.every((s) => s.status === (Date.parse(s.startsAt) > now ? 'free' : 'busy'))).toBe(true)
  })

  it('принимает параметр from: старт видимой части окна, конец не меняется', async () => {
    const today = MOSCOW_DAY.format(new Date())
    const tomorrow = MOSCOW_DAY.format(new Date(Date.now() + 24 * 60 * 60 * 1000))
    const lastDay = MOSCOW_DAY.format(new Date(Date.now() + 13 * 24 * 60 * 60 * 1000))
    const dayAfterWindow = MOSCOW_DAY.format(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000))
    const list = await slots(typeId, `?from=${tomorrow}`)
    const days = [...new Set(list.map((s) => MOSCOW_DAY.format(new Date(Date.parse(s.startsAt)))))]
    expect(days[0]).toBe(tomorrow)
    expect(days).toHaveLength(13)
    expect(days).not.toContain(today)
    expect(days[days.length - 1]).toBe(lastDay)
    expect(days).not.toContain(dayAfterWindow)
    for (const bad of ['05-12-2026', '2026-02-30', '2026-13-45']) {
      const res = await fetch(`${baseUrl}/meeting-types/${typeId}/slots?from=${bad}`)
      expect(res.status).toBe(400)
    }
  })

  it('записывает гостя на свободный слот, слот становится занятым', async () => {
    const list = await slots(typeId)
    const target = list.find((s) => s.status === 'free')!
    const res = await post('/meetings', {
      meetingTypeId: typeId,
      startsAt: target.startsAt,
      guestName: 'Иван',
    })
    expect(res.status).toBe(201)
    expect(res.body.guestName).toBe('Иван')
    expect(res.body.endsAt).toBe(moscowIso(Date.parse(target.startsAt) + 30 * 60 * 1000))
    const after = await slots(typeId)
    expect(after.find((s) => s.id === target.id)!.status).toBe('busy')
  })

  it('отклоняет пересечение с существующей встречей', async () => {
    const list = await slots(typeId)
    const target = list.find((s) => s.status === 'free')!
    await post('/meetings', {
      meetingTypeId: typeId,
      startsAt: target.startsAt,
      guestName: 'Первый',
    })
    const res = await post('/meetings', {
      meetingTypeId: typeId,
      startsAt: moscowIso(Date.parse(target.startsAt) + 15 * 60 * 1000),
      guestName: 'Второй',
    })
    expect(res.status).toBe(409)
    expect(res.body).toMatchObject({ code: 'overlap' })
  })

  it('разрешает касание: следующая встреча начинается в момент окончания предыдущей', async () => {
    const type = await post('/meeting-types', {
      name: 'Касание',
      durationMinutes: 30,
    })
    const typeIdTouch = type.body.id as string
    const list = await slots(typeIdTouch)
    const target = list.find(
      (s, i) =>
        s.status === 'free' &&
        list[i + 2] !== undefined &&
        list[i + 2].status === 'free' &&
        Date.parse(list[i + 2].startsAt) === Date.parse(s.startsAt) + 30 * 60 * 1000,
    )!
    const res = await post('/meetings', {
      meetingTypeId: typeIdTouch,
      startsAt: target.startsAt,
      guestName: 'Первый из пары',
    })
    expect(res.status).toBe(201)
    const touch = await post('/meetings', {
      meetingTypeId: typeIdTouch,
      startsAt: moscowIso(Date.parse(target.startsAt) + 30 * 60 * 1000),
      guestName: 'Сосед',
    })
    expect(touch.status).toBe(201)
  })

  it('при двух одновременных запросах на один слот проходит только один', async () => {
    const list = await slots(typeId)
    const target = list.find((s) => s.status === 'free')!
    const first = post('/meetings', {
      meetingTypeId: typeId,
      startsAt: target.startsAt,
      guestName: 'A',
    })
    const second = post('/meetings', {
      meetingTypeId: typeId,
      startsAt: target.startsAt,
      guestName: 'B',
    })
    const results = await Promise.all([first, second])
    expect(results.map((r) => r.status).sort()).toEqual([201, 409])
    expect(await isBusy(store, target.startsAt)).toBe(true)
  })

  it('запрещает удалять тип с предстоящими встречами', async () => {
    const res = await fetch(`${baseUrl}/meeting-types/${typeId}`, { method: 'DELETE' })
    expect(res.status).toBe(409)
    const created = await post('/meeting-types', {
      name: 'Без встреч',
      durationMinutes: 15,
    })
    const free = await fetch(`${baseUrl}/meeting-types/${created.body.id}`, {
      method: 'DELETE',
    })
    expect(free.status).toBe(204)
  })

  it('список встреч содержит только предстоящие и отсортирован по началу', async () => {
    const res = await fetch(`${baseUrl}/meetings`)
    const list = (await res.json()) as Array<{ startsAt: string }>
    expect(list.length).toBeGreaterThan(0)
    const now = Date.now()
    expect(list.every((m) => Date.parse(m.startsAt) > now)).toBe(true)
    for (let i = 1; i < list.length; i += 1) {
      expect(Date.parse(list[i].startsAt)).toBeGreaterThanOrEqual(
        Date.parse(list[i - 1].startsAt),
      )
    }
  })

  it('отклоняет старт вне шага и несуществующий тип', async () => {
    const list = await slots(typeId)
    const target = list.find((s) => s.status === 'free')!
    const odd = await post('/meetings', {
      meetingTypeId: typeId,
      startsAt: moscowIso(Date.parse(target.startsAt) + 7 * 60 * 1000),
      guestName: 'Мимо',
    })
    expect(odd.status).toBe(400)
    expect(odd.body).toMatchObject({ code: 'invalid-starts-at' })
    const unknown = await post('/meetings', {
      meetingTypeId: randomUUID(),
      startsAt: target.startsAt,
      guestName: 'Мимо',
    })
    expect(unknown.status).toBe(404)
  })

  it('отклоняет запись в прошедшее время и за пределами часов', async () => {
    const now = Date.now()
    const pastMoscow = moscowIso(now - 60 * 60 * 1000)
    const past = await post('/meetings', {
      meetingTypeId: typeId,
      startsAt: pastMoscow,
      guestName: 'Опоздавший',
    })
    expect(past.status).toBe(400)
    expect(past.body).toMatchObject({ code: 'invalid-starts-at' })

    const list = await slots(typeId)
    const target = list.find(
      (s, i) =>
        s.status === 'free' &&
        list[i + 1] !== undefined &&
        Date.parse(list[i + 1].startsAt) === Date.parse(s.startsAt) + 15 * 60 * 1000,
    )!
    const late = await post('/meeting-types', {
      name: 'Долгий',
      durationMinutes: 60,
    })
    const lateId = late.body.id as string
    const lateStart = moscowIso(Date.parse(target.startsAt) + 16 * 60 * 60 * 1000)
    const day = MOSCOW_DAY.format(new Date(Date.parse(target.startsAt) + 16 * 60 * 60 * 1000))
    const lateSlot = moscowIso(Date.parse(`${day}T17:30:00+03:00`))
    const beyond = await post('/meetings', {
      meetingTypeId: lateId,
      startsAt: lateSlot,
      guestName: 'Долгая встреча',
    })
    expect(beyond.status).toBe(400)
    expect(beyond.body).toMatchObject({ code: 'ends-after-hours' })
  })
})

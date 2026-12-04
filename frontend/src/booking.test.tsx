import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import App from './App.tsx'

const todayMoscow = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date())

const at = (hour: number) =>
  `${todayMoscow}T${String(hour).padStart(2, '0')}:00:00.000+03:00`

const type = {
  id: 't1',
  name: 'Звонок',
  description: 'Разговор на 30 минут',
  durationMinutes: 30,
}

const slots = [
  { id: 's1', startsAt: at(9), status: 'busy' },
  { id: 's2', startsAt: at(10), status: 'free' },
]

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    headers: new Headers(),
    text: async () => JSON.stringify(body),
  }
}

let postStatus = 201
let postBody: Record<string, unknown> = { code: 'overlap', message: 'Слот уже занят' }

const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
  const href = String(url)
  if (href.endsWith('/meetings') && init?.method === 'POST') {
    const body = JSON.parse(String(init.body)) as { startsAt: string; guestName: string }
    if (postStatus === 201) {
      return jsonResponse(201, {
        id: 'm1',
        meetingTypeId: 't1',
        startsAt: body.startsAt,
        endsAt: at(11),
        guestName: body.guestName,
      })
    }
    return jsonResponse(postStatus, postBody)
  }
  if (href.includes('/meeting-types/t1/slots')) {
    return jsonResponse(200, slots)
  }
  if (href.endsWith('/meeting-types/t1')) {
    return jsonResponse(200, type)
  }
  if (href.endsWith('/meeting-types')) {
    return jsonResponse(200, [type])
  }
  return jsonResponse(404, { code: 'not-found', message: 'нет маршрута' })
})

function renderApp(route: string) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  createRoot(container).render(
    <StrictMode>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </StrictMode>,
  )
}

beforeAll(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  document.body.innerHTML = ''
})

afterAll(() => {
  vi.unstubAllGlobals()
})

it('гость проходит запись: слот, «Продолжить», имя, подтверждение', async () => {
  renderApp('/book')

  const typeCard = await screen.findByText('Звонок')
  typeCard.click()

  await screen.findByText('Статус слотов')

  const busySlot = screen.getByRole('button', { name: /09:00 - 09:30 Занято/ })
  expect(busySlot.hasAttribute('disabled')).toBe(true)

  const next = screen.getByRole('button', { name: 'Продолжить' })
  expect(next.hasAttribute('disabled')).toBe(true)

  const slot = screen.getByRole('button', { name: /10:00 - 10:30 Свободно/ })
  expect(slot.hasAttribute('disabled')).toBe(false)
  fireEvent.click(slot)

  const nextReady = await screen.findByRole('button', { name: 'Продолжить' })
  expect(nextReady.hasAttribute('disabled')).toBe(false)
  fireEvent.click(nextReady)

  await screen.findByText('Подтверждение записи')

  const nameInput = await screen.findByLabelText('Имя')
  fireEvent.change(nameInput, { target: { value: 'Иван' } })

  const change = screen.getByRole('button', { name: 'Изменить' })
  fireEvent.click(change)

  await screen.findByText('Статус слотов')

  fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }))
  expect((await screen.findByLabelText('Имя') as HTMLInputElement).value).toBe('Иван')

  fireEvent.click(screen.getByRole('button', { name: 'Подтвердить запись' }))

  expect(await screen.findByText('Встреча подтверждена. До встречи!')).toBeDefined()
  const posted = fetchMock.mock.calls.find(
    (call) => String(call[0]).endsWith('/meetings'),
  )?.[1] as RequestInit
  expect(JSON.parse(String(posted.body))).toMatchObject({
    meetingTypeId: 't1',
    guestName: 'Иван',
  })
})

it('занятый слот на подтверждении показывает сообщение об ошибке', async () => {
  postStatus = 409
  postBody = { code: 'overlap', message: 'Слот уже занят, выберите другое время' }

  renderApp('/book')

  const typeCard = await screen.findByText('Звонок')
  typeCard.click()

  await screen.findByText('Статус слотов')

  fireEvent.click(await screen.findByRole('button', { name: /10:00 - 10:30 Свободно/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Продолжить' }))

  await screen.findByText('Подтверждение записи')
  fireEvent.change(await screen.findByLabelText('Имя'), { target: { value: 'Пётр' } })
  fireEvent.click(screen.getByRole('button', { name: 'Подтвердить запись' }))

  expect(await screen.findByText('Слот уже занят, выберите другое время')).toBeDefined()
})

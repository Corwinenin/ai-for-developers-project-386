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

const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
  const href = String(url)
  if (href.endsWith('/meetings') && init?.method === 'POST') {
    const body = JSON.parse(String(init.body)) as { startsAt: string; guestName: string }
    return jsonResponse(201, {
      id: 'm1',
      meetingTypeId: 't1',
      startsAt: body.startsAt,
      endsAt: '2026-12-10T10:30:00.000+03:00',
      guestName: body.guestName,
    })
  }
  if (href.includes('/meeting-types/t1/slots')) {
    return jsonResponse(200, slots)
  }
  if (href.endsWith('/meeting-types')) {
    return jsonResponse(200, [
      { id: 't1', name: 'Звонок', description: 'Разговор на 30 минут', durationMinutes: 30 },
    ])
  }
  return jsonResponse(404, { code: 'not-found', message: 'нет маршрута' })
})

beforeAll(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  document.body.innerHTML = ''
})

afterAll(() => {
  vi.unstubAllGlobals()
})

it('гость проходит путь записи: тип, слот, имя, подтверждение', async () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  createRoot(container).render(
    <StrictMode>
      <MemoryRouter initialEntries={['/book']}>
        <App />
      </MemoryRouter>
    </StrictMode>,
  )

  const typeCard = await screen.findByText('Звонок')
  typeCard.click()

  await screen.findByText('Выберите время')

  const nameInput = await screen.findByLabelText('Ваше имя')
  fireEvent.change(nameInput, { target: { value: 'Иван' } })

  const slotButton = await screen.findByRole('button', { name: '10:00' })
  slotButton.click()

  expect(await screen.findByText('Вы записаны')).toBeDefined()
  const posted = fetchMock.mock.calls.find(
    (call) => String(call[0]).endsWith('/meetings'),
  )?.[1] as RequestInit
  expect(JSON.parse(String(posted.body))).toMatchObject({
    meetingTypeId: 't1',
    guestName: 'Иван',
  })
})

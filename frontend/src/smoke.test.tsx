import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'

it('starts the app from the entry point and renders the booking page', async () => {
  document.body.innerHTML = '<div id="root"></div>'

  await import('./main.tsx')

  expect(await screen.findByRole('heading', { name: 'Запись на звонок' })).toBeDefined()
  expect(screen.getAllByRole('link', { name: 'Записаться' }).length).toBe(2)
})

import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeEach, vi } from 'vitest'

// Base UI и React пишут предупреждения через console.error. Тест, который
// печатает такое предупреждение, должен падать: иначе ошибка в разметке
// проходит мимо зелёного прогона.
const consoleError = vi.spyOn(console, 'error')

beforeEach(() => {
  consoleError.mockClear()
})

afterEach(() => {
  cleanup()

  const calls = consoleError.mock.calls
  if (calls.length === 0) {
    return
  }

  const message = calls
    .map((args) =>
      args
        .map((arg) => (arg instanceof Error ? arg.message : String(arg)))
        .join(' '),
    )
    .join('\n')

  consoleError.mockClear()
  throw new Error(`console.error вызван в тесте:\n${message}`)
})

afterAll(() => {
  consoleError.mockRestore()
})

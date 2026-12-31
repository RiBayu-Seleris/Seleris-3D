import { expect, it } from 'vitest'
import { originAllowed, startServer } from '../src/gateway.ts'

const strict = { frontendOrigin: 'https://journey.example', allowLoopback: false }
const local = { frontendOrigin: 'http://localhost:5173', allowLoopback: true }

it('accepts only the configured origin when loopback is off', () => {
  expect(originAllowed('https://journey.example', 'api.example', strict)).toBe(true)
  expect(originAllowed('http://localhost:5174', 'api.example', strict)).toBe(false)
  expect(originAllowed(undefined, 'api.example', strict)).toBe(true)
})

it('accepts any loopback dev port when loopback is on', () => {
  expect(originAllowed('http://localhost:5174', '127.0.0.1:2567', local)).toBe(true)
  expect(originAllowed('http://127.0.0.1:5180', '127.0.0.1:2567', local)).toBe(true)
  expect(originAllowed('https://localhost:5174', '127.0.0.1:2567', local)).toBe(false)
  expect(originAllowed('http://localhost.evil.example', '127.0.0.1:2567', local)).toBe(false)
  expect(originAllowed('http://192.168.1.5:5174', '127.0.0.1:2567', local)).toBe(false)
})

it('refuses to boot with loopback origins in production', async () => {
  await expect(startServer({ port: 0, env: { NODE_ENV: 'production', SESSION_SECRET: 'x'.repeat(32), ALLOW_LOOPBACK_ORIGINS: '1' } })).rejects.toThrow(
    'ALLOW_LOOPBACK_ORIGINS is not allowed in production',
  )
})

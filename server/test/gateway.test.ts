import { expect, it } from 'vitest'
import { PROTOCOL_VERSION } from '../../shared/protocol.ts'
import type { WorldConfig } from '../../shared/world/types.ts'
import { projectPublicWorld } from '../../shared/world/publicProjection.ts'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import { boot, waitForMessage } from './helpers.ts'

it('serves projected world data in HTTP and welcome and exposes provisional capacity', async () => {
  const zones = SYNTHETIC_WORLD.zones.map((zone) => ({ ...zone, serverNote: 'private-sentinel' }))
  const world = { ...SYNTHETIC_WORLD, zones }
  const server = await boot(world)
  const expected = projectPublicWorld(world)
  expect(await (await server.get('/v1/world')).json()).toEqual(expected)
  const health = await server.get('/healthz')
  expect(await health.json()).toEqual({ status: 'ok', capacity: { basis: 'provisional', verified: false } })
  expect(await (await server.get('/metrics')).json()).toMatchObject({ capacity: { basis: 'provisional', verified: false } })

  const guest = await server.session(' <b>Guest</b> ')
  expect(guest.displayName).toBe('b Guest b')
  const room = await server.join(guest)
  await waitForMessage(room, 'welcome')
  expect(room.messages[0]).toEqual({
    type: 'welcome', protocolVersion: PROTOCOL_VERSION, sessionId: guest.sessionId,
    instanceId: room.room.roomId, world: expected,
  })
  await expect.poll(() => room.avatar(guest.sessionId)?.displayName).toBe(guest.displayName)
})

it('validates protocol version and bearer credentials and blocks direct matchmaking and internal zones', async () => {
  const server = await boot()
  const request = { protocolVersion: PROTOCOL_VERSION }
  const guest = await server.session()
  expect((await server.post('/v1/join', request)).status).toBe(401)
  expect((await server.post('/v1/join', request, `${guest.token}a`)).status).toBe(401)
  const incompatible = await server.post('/v1/join', { protocolVersion: PROTOCOL_VERSION + 1 }, guest.token)
  expect(incompatible.status).toBe(426)
  expect(await incompatible.json()).toEqual({ type: 'rejected', reason: 'protocol' })
  expect((await server.request(guest, { zoneId: 'service-a' })).status).toBe(401)
  const room = await server.join(guest)
  expect((await server.post(`/matchmake/joinById/${room.room.roomId}`, {})).status).toBe(404)

  const websocket = new WebSocket(`${server.url.replace('http:', 'ws:')}/${room.ticket.reservation.processId}/${room.room.roomId}?sessionId=${guest.sessionId}`)
  await expect(new Promise((resolve, reject) => {
    websocket.addEventListener('error', resolve, { once: true })
    websocket.addEventListener('open', () => { websocket.close(); reject(new Error('unexpected upgrade')) }, { once: true })
  })).resolves.toBeDefined()
})

it('refreshes a valid guest session and enforces the HTTP body limit and browser origin', async () => {
  const server = await boot()
  const guest = await server.session()
  const refresh = await server.post('/v1/session', { displayName: 'New Name' }, guest.token)
  expect(refresh.status).toBe(200)
  expect(refresh.headers.get('cache-control')).toBe('no-store')
  expect(await refresh.json()).toMatchObject({ sessionId: guest.sessionId, displayName: guest.displayName })
  expect((await server.post('/v1/session', { displayName: 'x'.repeat(5000) })).status).toBe(413)
  const origin = 'http://localhost:5173'
  const preflight = await fetch(server.url + '/v1/join', { method: 'OPTIONS', headers: { Origin: origin } })
  expect(preflight.status).toBe(204)
  expect(preflight.headers.get('access-control-allow-origin')).toBe(origin)
  expect((await fetch(server.url + '/v1/world', { headers: { Origin: 'http://localhost:9999' } })).status).toBe(403)
})

it.each([
  SYNTHETIC_WORLD,
  { ...SYNTHETIC_WORLD, media: { ...SYNTHETIC_WORLD.media, video: true, serverEnforcedSubscriptions: true } } satisfies WorldConfig,
])('fails closed with media-disabled even when LiveKit is absent', async (world) => {
  const server = await boot(world)
  const response = await server.post('/v1/media/token', {})
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ error: 'media-disabled' })
})

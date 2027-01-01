import { setTimeout as delay } from 'node:timers/promises'
import { expect, it } from 'vitest'
import { DEFAULT_MOVE_LIMITS } from '../../shared/movement.ts'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import { MESSAGE_CHANNEL, REPLACED } from '../src/wire.ts'
import { boot, move, waitForMessage, type JoinedRoom } from './helpers.ts'

const { capacity } = SYNTHETIC_WORLD

function ack(connection: JoinedRoom, seq: number) {
  return connection.messages.find((message) => message.type === 'ack' && message.seq === seq)
}

it('acknowledges the newest sequence and clamps forged burst movement to a single server step', async () => {
  const server = await boot({ ...SYNTHETIC_WORLD, capacity: { ...capacity, tickHz: 2, patchHz: 2 } })
  const guest = await server.session()
  const connection = await server.join(guest)
  const [spawnX, , spawnZ] = SYNTHETIC_WORLD.spawn.position
  connection.send(move(0, 0))
  await expect.poll(() => ack(connection, 0)).toBeDefined()
  for (let seq = 1; seq <= 18; seq++) {
    connection.room.send(MESSAGE_CHANNEL, {
      type: 'move', seq, intent: { forward: 1, strafe: 1, yaw: 0, sprint: true, dt: 1000 },
      dt: 1000, x: 999, z: 999, clientTime: 9999999,
    })
  }
  await expect.poll(() => ack(connection, 18)).toBeDefined()
  const result = ack(connection, 18)
  expect(result?.type).toBe('ack')
  if (result?.type !== 'ack') throw new Error('missing movement ack')
  const travel = Math.hypot(result.x - spawnX, result.z - spawnZ)
  const clamp = DEFAULT_MOVE_LIMITS.runSpeed * DEFAULT_MOVE_LIMITS.maxStepSeconds
  expect(travel).toBeLessThanOrEqual(clamp + 1e-10)
  expect(travel).toBeCloseTo(clamp, 6)
  expect(ack(connection, 17)).toBeUndefined()
  connection.send(move(12, -1))
  connection.send(move(19, 0))
  await expect.poll(() => ack(connection, 19)).toMatchObject({ x: result.x, z: result.z })
  expect(ack(connection, 12)).toBeUndefined()
})

it('syncs wrapped facing independently of movement and falls back to wrapped yaw', async () => {
  const rates = { tickHz: 2, patchHz: 2 }
  const ackPoll = { timeout: 2 * (1000 / rates.tickHz) }
  const patchPoll = { timeout: 2 * (1000 / rates.patchHz) }
  const server = await boot({ ...SYNTHETIC_WORLD, capacity: { ...capacity, ...rates } })
  const [walker, viewer] = await Promise.all([server.session(), server.session()])
  const moving = await server.join(walker)
  const observer = await server.join(viewer)
  await expect.poll(() => observer.avatar(walker.sessionId), patchPoll).toBeDefined()

  const [spawnX, , z] = SYNTHETIC_WORLD.spawn.position
  const x = spawnX + DEFAULT_MOVE_LIMITS.walkSpeed * DEFAULT_MOVE_LIMITS.maxStepSeconds
  moving.send({
    type: 'move', seq: 1,
    intent: { forward: 0, strafe: 1, yaw: 0, sprint: false, facing: 5 * Math.PI / 2 },
  })
  await expect.poll(() => ack(moving, 1), ackPoll).toEqual({ type: 'ack', seq: 1, x, z, yaw: 0 })
  await expect.poll(() => observer.avatar(walker.sessionId), patchPoll).toMatchObject({
    x, z, yaw: 0, facing: expect.closeTo(Math.PI / 2, 6),
  })

  moving.send({ type: 'move', seq: 2, intent: { forward: 0, strafe: 0, yaw: 2 * Math.PI - 1, sprint: false } })
  await expect.poll(() => ack(moving, 2), ackPoll).toEqual({ type: 'ack', seq: 2, x, z, yaw: -1 })
  await expect.poll(() => observer.avatar(walker.sessionId), patchPoll).toMatchObject({ x, z, yaw: -1, facing: -1 })
})

it('rejects forged facing values and keeps the observer pose at the spawn yaw', async () => {
  const spawn = { ...SYNTHETIC_WORLD.spawn, facing: 2 * Math.PI + 0.5 }
  const server = await boot({ ...SYNTHETIC_WORLD, spawn })
  const [walker, viewer] = await Promise.all([server.session(), server.session()])
  const moving = await server.join(walker)
  const observer = await server.join(viewer)
  const [x, , z] = spawn.position
  const pose = { x, z, yaw: 0.5, facing: 0.5 }
  await expect.poll(() => observer.avatar(walker.sessionId)).toMatchObject(pose)

  const forged = ['1', Infinity, 900]
  for (const [seq, facing] of forged.entries()) {
    moving.room.send(MESSAGE_CHANNEL, {
      type: 'move', seq, intent: { forward: 1, strafe: 0, yaw: -1, sprint: false, facing },
    })
  }
  moving.send({ type: 'ping', sentAt: 1 })
  await waitForMessage(moving, 'pong')
  await delay(200)
  expect(server.metrics.invalidMessages).toBe(forged.length)
  expect(moving.messages.filter(({ type }) => type === 'ack')).toEqual([])
  expect(observer.avatar(walker.sessionId)).toMatchObject(pose)
})

it('filters far peers in initial schema state and removes and restores peers via patches', async () => {
  const interest = { cellSize: 1, viewRadius: 2, maxVisiblePeers: 2 }
  const server = await boot({ ...SYNTHETIC_WORLD, capacity: { ...capacity, interest } })
  const viewer = await server.session('Viewer')
  const walker = await server.session('Walker')
  const observer = await server.join(viewer)
  const moving = await server.join(walker)
  await expect.poll(() => observer.avatar(walker.sessionId)).toBeDefined()

  let seq = 0
  for (let i = 0; i < 10; i++) {
    moving.send(move(++seq, 1))
    await delay(85)
  }
  moving.send(move(++seq, 0))
  await expect.poll(() => ack(moving, seq)).toBeDefined()
  await expect.poll(() => observer.avatar(walker.sessionId)).toBeUndefined()
  await expect.poll(() => moving.avatar(viewer.sessionId)).toBeUndefined()

  const bystander = await server.session('Bystander')
  const late = await server.join(bystander)
  await expect.poll(() => late.avatar(viewer.sessionId)).toBeDefined()
  expect(late.avatar(walker.sessionId)).toBeUndefined()
  expect(late.avatar(bystander.sessionId)).toBeDefined()

  for (let i = 0; i < 8; i++) {
    moving.send(move(++seq, -1))
    await delay(85)
  }
  moving.send(move(++seq, 0))
  await expect.poll(() => observer.avatar(walker.sessionId)).toBeDefined()
  await expect.poll(() => late.avatar(walker.sessionId)).toBeDefined()
})

it('scales out when an outstanding reservation fills a public room and drains empty rooms', async () => {
  const instance = { ...capacity.instance, softLimit: 1, hardLimit: 1 }
  const allocation = { ...capacity.allocation, drainAfterMs: 120 }
  const server = await boot({ ...SYNTHETIC_WORLD, capacity: { ...capacity, instance, allocation } })
  const [a, b] = await Promise.all([server.session(), server.session()])
  const [first, second] = await Promise.all([server.reserve(a), server.reserve(b)])
  expect(first.reservation.roomId).not.toBe(second.reservation.roomId)
  const [left, right] = await Promise.all([server.connect(first), server.connect(second)])
  expect(server.metrics.instancesCreated).toBe(2)
  await Promise.all([left.room.leave(), right.room.leave()])
  await expect.poll(async () => (await (await server.get('/metrics')).json() as { instances: number }).instances).toBe(0)
})

it('resumes the same avatar during reconnect grace and replaces an older connection at the hard limit', async () => {
  const instance = { ...capacity.instance, softLimit: 1, hardLimit: 1 }
  const allocation = { ...capacity.allocation, reconnectGraceMs: 1000 }
  const server = await boot({ ...SYNTHETIC_WORLD, capacity: { ...capacity, instance, allocation } })
  const guest = await server.session()
  const first = await server.join(guest)
  first.send(move(1, 1))
  await expect.poll(() => ack(first, 1)).toBeDefined()
  const facing = -1.25
  first.send({ type: 'move', seq: 2, intent: { forward: 0, strafe: 0, yaw: 0, sprint: false, facing } })
  await expect.poll(() => ack(first, 2)).toBeDefined()
  const position = ack(first, 2)
  if (position?.type !== 'ack') throw new Error('missing movement ack')
  const pose = { x: position.x, z: position.z, yaw: position.yaw, facing }
  await first.room.leave(false)

  const resumed = await server.join(guest)
  expect(resumed.room.roomId).toBe(first.room.roomId)
  expect(resumed.room.sessionId).not.toBe(first.room.sessionId)
  await expect.poll(() => resumed.avatar(guest.sessionId)).toMatchObject(pose)

  const replaced = new Promise<number>((resolve) => resumed.room.onLeave.once(resolve))
  const replacement = await server.join(guest)
  expect(await replaced).toBe(REPLACED)
  expect(replacement.room.roomId).toBe(first.room.roomId)
  await expect.poll(() => replacement.avatar(guest.sessionId)).toMatchObject(pose)
  replacement.send({ type: 'ping', sentAt: 23 })
  await waitForMessage(replacement, 'pong')
})

it('drops invalid messages, counts them, and disconnects after repeated abuse', async () => {
  const server = await boot()
  const guest = await server.session()
  const connection = await server.join(guest)
  connection.room.send(MESSAGE_CHANNEL, { type: 'move', seq: 99, intent: { forward: 12, strafe: 0, yaw: 0, sprint: true } })
  connection.room.send('wrong-channel', { type: 'ping', sentAt: 10 })
  connection.send({ type: 'ping', sentAt: 20 })
  await waitForMessage(connection, 'pong')
  expect(connection.messages).toContainEqual(expect.objectContaining({ type: 'pong', sentAt: 20 }))
  expect(ack(connection, 99)).toBeUndefined()
  expect(connection.avatar(guest.sessionId)?.z).toBe(SYNTHETIC_WORLD.spawn.position[2])
  expect(server.metrics.invalidMessages).toBe(2)

  const ended = new Promise<number>((resolve) => connection.room.onLeave.once(resolve))
  for (let i = 0; i < 3; i++) connection.room.send(MESSAGE_CHANNEL, { type: 'unknown' })
  expect(await ended).toBe(4002)
  expect(server.metrics.invalidMessages).toBe(5)
})

it('limits per-connection message bursts and rejects oversized WebSocket payloads', async () => {
  const server = await boot()
  const flood = await server.join(await server.session())
  const kicked = new Promise<number>((resolve) => flood.room.onLeave.once(resolve))
  for (let i = 0; i < 60; i++) flood.send({ type: 'ping', sentAt: i })
  expect(await kicked).toBe(4002)
  expect(flood.messages).toContainEqual({ type: 'rejected', reason: 'rate', retryAfterMs: 1000 })
  expect(server.metrics.rateLimitedMessages).toBeGreaterThanOrEqual(5)

  const oversized = await server.join(await server.session())
  const closed = new Promise<number>((resolve) => oversized.room.onLeave.once(resolve))
  oversized.room.send(MESSAGE_CHANNEL, { type: 'ping', sentAt: 1, padding: 'x'.repeat(5000) })
  expect(await closed).toBe(1009)
})

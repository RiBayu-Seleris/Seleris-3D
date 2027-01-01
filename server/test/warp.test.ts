import { setTimeout as delay } from 'node:timers/promises'
import { expect, it } from 'vitest'
import type { AnchorSet } from '../../shared/anchors.ts'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import { boot, geometryFiles, waitForMessage } from './helpers.ts'

const near = { id: 'near', zoneId: 'lobby', x: 0.5, z: 4, yaw: 0.5 }
const far = { id: 'far', zoneId: 'lobby', x: 7, z: 4, yaw: 1.5 }
const foreign = { id: 'foreign', zoneId: 'gallery-a', x: 15, z: 0, yaw: 2 }
const anchors: AnchorSet = { schemaVersion: 1, anchors: [near, far, foreign] }

it('acks the current seq, cancels movement and updates both client views on a warp', async () => {
  const { capacity } = SYNTHETIC_WORLD
  const world = { ...SYNTHETIC_WORLD, capacity: { ...capacity, interest: { ...capacity.interest, cellSize: 1, viewRadius: 2 } } }
  const server = await boot(world, await geometryFiles({ anchors }))
  const [a, b] = await Promise.all([server.session(), server.session()])
  const walker = await server.join(a)
  const observer = await server.join(b)
  expect(walker.room.roomId).toBe(observer.room.roomId)
  await expect.poll(() => observer.avatar(a.sessionId)).toBeDefined()
  await expect.poll(() => walker.avatar(b.sessionId)).toBeDefined()

  walker.send({ type: 'move', seq: 6, intent: { forward: 0, strafe: 0, yaw: 0, sprint: false, facing: -1 } })
  await expect.poll(() => observer.avatar(a.sessionId)?.facing).toBe(-1)
  const motion = { type: 'move', seq: 7, intent: { forward: 1, strafe: 0, yaw: 0, sprint: true, facing: -2 } } as const
  walker.send(motion)
  walker.send({ type: 'warp', anchorId: far.id })
  await expect.poll(() => walker.messages).toContainEqual({ type: 'ack', seq: 7, x: far.x, z: far.z, yaw: far.yaw })
  await expect.poll(() => observer.avatar(a.sessionId)).toBeUndefined()
  await expect.poll(() => walker.avatar(b.sessionId)).toBeUndefined()

  walker.send(motion)
  await delay(200)
  expect(walker.avatar(a.sessionId)).toMatchObject({ x: far.x, z: far.z, yaw: far.yaw, facing: far.yaw })
  walker.send({ type: 'warp', anchorId: near.id })
  await expect.poll(() => walker.messages).toContainEqual({ type: 'ack', seq: 7, x: near.x, z: near.z, yaw: near.yaw })
  await expect.poll(() => observer.avatar(a.sessionId)).toMatchObject({ x: near.x, z: near.z, yaw: near.yaw, facing: near.yaw })
  await expect.poll(() => walker.avatar(b.sessionId)).toBeDefined()
})

it('counts unknown, foreign-zone and excess warps and restores the allowance after a second', async () => {
  const server = await boot(SYNTHETIC_WORLD, await geometryFiles({ anchors }))
  const guest = await server.session()
  const connection = await server.join(guest)
  for (const anchorId of [foreign.id, 'unknown', near.id, far.id, near.id]) {
    connection.send({ type: 'warp', anchorId })
  }
  connection.send({ type: 'ping', sentAt: 1 })
  await waitForMessage(connection, 'pong')
  const acks = () => connection.messages.filter(({ type }) => type === 'ack')
  expect(acks()).toEqual([
    { type: 'ack', seq: 0, x: near.x, z: near.z, yaw: near.yaw },
    { type: 'ack', seq: 0, x: far.x, z: far.z, yaw: far.yaw },
  ])
  expect(server.metrics.invalidMessages).toBe(3)
  await expect.poll(() => connection.avatar(guest.sessionId)).toMatchObject({ x: far.x, z: far.z, yaw: far.yaw })

  await delay(1050)
  connection.send({ type: 'warp', anchorId: near.id })
  await expect.poll(() => acks().length).toBe(3)
  expect(server.metrics.invalidMessages).toBe(3)

  const closed = new Promise<number>((resolve) => connection.room.onLeave.once(resolve))
  connection.send({ type: 'warp', anchorId: 'unknown' })
  connection.send({ type: 'warp', anchorId: 'unknown' })
  expect(await closed).toBe(4002)
  expect(server.metrics.invalidMessages).toBe(5)
})

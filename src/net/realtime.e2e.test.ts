import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startServer } from '../../server/src/gateway.ts'
import { peerEntry, usePeerDirectory } from './peers'
import { RealtimeConnection, type Ack } from './RealtimeConnection'
import { useRealtime } from './realtimeStatus'

let server: Awaited<ReturnType<typeof startServer>>

beforeAll(async () => {
  server = await startServer({ port: 0, env: { NODE_ENV: 'test', FRONTEND_ORIGIN: window.location.origin } })
})

afterAll(async () => {
  await server?.close()
})

async function until(check: () => boolean, timeoutMs = 4000): Promise<void> {
  const started = Date.now()
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error('timed out')
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

describe('RealtimeConnection against the real server', () => {
  it('joins, sees another visitor, and receives authoritative acks', async () => {
    const acks: Ack[] = []
    const alice = new RealtimeConnection(server.url, 'Alice', () => undefined)
    const bob = new RealtimeConnection(server.url, 'Bob', (ack) => acks.push(ack))
    try {
      alice.enterZone('lobby', 0)
      await until(() => alice.connected)
      expect(useRealtime.getState().status).toBe('online')
      bob.enterZone('lobby', 0)
      await until(() => bob.connected)
      const bobId = bob.selfId ?? ''
      await until(() => usePeerDirectory.getState().ids.includes(bobId))
      expect(peerEntry(bobId)?.name).toBe('Bob')

      for (let step = 0; step < 12; step += 1) {
        bob.sendMove({ forward: 1, strafe: 0, yaw: 0, sprint: true })
        await new Promise((resolve) => setTimeout(resolve, 66))
      }
      await until(() => acks.length > 3)
      const last = acks[acks.length - 1]
      expect(Number.isFinite(last.x) && Number.isFinite(last.z)).toBe(true)
      expect(acks.every((ack, index) => index === 0 || ack.seq >= acks[index - 1].seq)).toBe(true)
      await until(() => (peerEntry(bobId)?.buffer.size ?? 0) > 1)
    } finally {
      await alice.close()
      await bob.close()
    }
  }, 15000)

  it('moves the same visitor between zones', async () => {
    const walker = new RealtimeConnection(server.url, 'Walker', () => undefined)
    const watcher = new RealtimeConnection(server.url, 'Watcher', () => undefined)
    try {
      watcher.enterZone('gallery-a', 0)
      await until(() => watcher.connected)
      walker.enterZone('lobby', 0)
      await until(() => walker.connected && useRealtime.getState().zoneId === 'lobby')
      const walkerId = walker.selfId ?? ''
      walker.enterZone('gallery-a', 0)
      await until(() => walker.connected && useRealtime.getState().zoneId === 'gallery-a')
      expect(walker.selfId).toBe(walkerId)
      await until(() => usePeerDirectory.getState().ids.includes(walkerId))
    } finally {
      await walker.close()
      await watcher.close()
    }
  }, 15000)

  it('backs off instead of hammering when the gateway refuses', async () => {
    const lost = new RealtimeConnection(server.url, 'Lost', () => undefined)
    try {
      lost.enterZone('no-such-zone', 0)
      await until(() => useRealtime.getState().status === 'retrying')
      expect(lost.connected).toBe(false)
    } finally {
      await lost.close()
    }
  })
})

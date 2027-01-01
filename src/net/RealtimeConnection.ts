import { Callbacks, Client, type Room } from '@colyseus/sdk'
import type { MoveIntent } from '../../shared/movement'
import type { ClientMessage, ServerMessage } from '../../shared/protocol'
import { GatewayError, openSession, reserveSeat, type GuestSession } from './gateway'
import { clearPeers, removePeer, upsertPeer } from './peers'
import { useRealtime } from './realtimeStatus'

interface AvatarView {
  displayName: string
  x: number
  z: number
  yaw: number
  facing?: number
}

interface ZoneView {
  avatars: unknown
}

interface ZoneCallbacks {
  onAdd(property: 'avatars', handler: (avatar: AvatarView, id: string) => void): () => void
  onRemove(property: 'avatars', handler: (avatar: AvatarView, id: string) => void): () => void
  onChange(instance: AvatarView, handler: () => void): () => void
}

export interface Ack {
  readonly seq: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}

const SESSION_REFRESH_MARGIN_MS = 60_000
const MAX_RETRY_MS = 30_000

export class RealtimeConnection {
  private readonly client: Client
  private session: GuestSession | null = null
  private room: Room<unknown, ZoneView> | null = null
  private zoneId: string | null = null
  private floorY = 0
  private seq = 0
  private retryMs = 2000
  private retryTimer = 0
  private refreshTimer = 0
  private closed = false
  private joining = false

  private readonly base: string
  private readonly displayName: string
  private readonly onAck: (ack: Ack) => void

  constructor(base: string, displayName: string, onAck: (ack: Ack) => void) {
    this.base = base
    this.displayName = displayName
    this.onAck = onAck
    this.client = new Client(base)
  }

  get connected(): boolean {
    return this.room !== null
  }

  get selfId(): string | null {
    return this.session?.sessionId ?? null
  }

  enterZone(zoneId: string, floorY: number): void {
    if (this.closed || (zoneId === this.zoneId && (this.room || this.retryTimer || this.joining))) return
    this.zoneId = zoneId
    this.floorY = floorY
    clearTimeout(this.retryTimer)
    this.retryTimer = 0
    void this.leaveRoom().then(() => this.join())
  }

  sendMove(intent: MoveIntent): void {
    this.seq = (this.seq + 1) % 2 ** 31
    this.send({ type: 'move', seq: this.seq, intent })
  }

  sendWarp(anchorId: string): void {
    this.send({ type: 'warp', anchorId })
  }

  async close(): Promise<void> {
    this.closed = true
    clearTimeout(this.retryTimer)
    clearTimeout(this.refreshTimer)
    await this.leaveRoom()
    useRealtime.getState().setStatus('off')
  }

  private send(message: ClientMessage): void {
    this.room?.send('message', message)
  }

  private async ensureSession(): Promise<GuestSession> {
    if (this.session && this.session.expiresAt - Date.now() > SESSION_REFRESH_MARGIN_MS) return this.session
    this.session = await openSession(this.base, this.displayName, this.session ?? undefined)
    clearTimeout(this.refreshTimer)
    this.refreshTimer = setTimeout(() => void this.refreshSession(), Math.max(this.session.expiresAt - Date.now() - SESSION_REFRESH_MARGIN_MS, 5000))
    return this.session
  }

  private async refreshSession(): Promise<void> {
    if (this.closed) return
    try {
      this.session = await openSession(this.base, this.displayName, this.session ?? undefined)
      this.refreshTimer = setTimeout(() => void this.refreshSession(), Math.max(this.session.expiresAt - Date.now() - SESSION_REFRESH_MARGIN_MS, 5000))
    } catch {
      this.session = null
    }
  }

  private async join(): Promise<void> {
    const zoneId = this.zoneId
    if (!zoneId || this.closed) return
    useRealtime.getState().setStatus('connecting', zoneId)
    this.joining = true
    try {
      const session = await this.ensureSession()
      const reservation = await reserveSeat(this.base, session, zoneId)
      const room = await this.client.consumeSeatReservation<ZoneView>(reservation)
      if (this.closed || zoneId !== this.zoneId) {
        await room.leave()
        return
      }
      room.reconnection.enabled = false
      this.attach(room)
      this.retryMs = 2000
      useRealtime.getState().setStatus('online', zoneId)
    } catch (error) {
      if (error instanceof GatewayError && error.status === 401) this.session = null
      console.warn('[realtime] join failed', error instanceof GatewayError ? error.status : error)
      this.scheduleRetry(error instanceof GatewayError ? error.retryAfterMs : undefined)
    } finally {
      this.joining = false
    }
  }

  private attach(room: Room<unknown, ZoneView>): void {
    this.room = room
    const floorY = this.floorY
    const callbacks = Callbacks.get(room as unknown as Parameters<typeof Callbacks.get>[0]) as unknown as ZoneCallbacks
    callbacks.onAdd('avatars', (avatar, id) => {
      if (id === this.selfId) return
      const push = () =>
        upsertPeer(id, avatar.displayName, {
          at: performance.now(),
          x: avatar.x,
          y: floorY,
          z: avatar.z,
          yaw: avatar.yaw,
          facing: typeof avatar.facing === 'number' && Number.isFinite(avatar.facing) ? avatar.facing : avatar.yaw,
        })
      push()
      callbacks.onChange(avatar, push)
    })
    callbacks.onRemove('avatars', (_avatar, id) => removePeer(id))
    room.onMessage('message', (message: ServerMessage) => {
      if (message.type === 'ack') this.onAck(message)
    })
    room.onLeave(() => {
      if (this.room !== room) return
      this.room = null
      clearPeers()
      if (!this.closed) this.scheduleRetry()
    })
  }

  private scheduleRetry(afterMs?: number): void {
    if (this.closed) return
    useRealtime.getState().setStatus('retrying', this.zoneId)
    const wait = afterMs ?? this.retryMs
    this.retryMs = Math.min(this.retryMs * 2, MAX_RETRY_MS)
    clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(() => {
      this.retryTimer = 0
      void this.join()
    }, wait)
  }

  private async leaveRoom(): Promise<void> {
    const room = this.room
    this.room = null
    clearPeers()
    if (room) await room.leave().catch(() => undefined)
  }
}

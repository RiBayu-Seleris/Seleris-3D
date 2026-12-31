import { expect, it } from 'vitest'
import { SYNTHETIC_WORLD } from '../../shared/world/syntheticWorld.ts'
import { boot, waitForMessage, type GuestSession, type JoinedRoom } from './helpers.ts'
import type { JoinResult } from '../src/wire.ts'

const zoneId = 'meeting-a'
const seatId = 'meeting-a-seat-1'
const { capacity } = SYNTHETIC_WORLD

async function invite(host: JoinedRoom, target: GuestSession, targetRoom: JoinedRoom) {
  host.send({ type: 'invite', targetId: target.sessionId, zoneId })
  await expect.poll(() => targetRoom.invitations.length).toBe(1)
  const invitation = targetRoom.invitations[0]
  expect(invitation).toMatchObject({ targetId: target.sessionId, zoneId, meetingId: host.ticket.meetingId })
  return { invitationId: invitation.invitationId, meetingId: invitation.meetingId }
}

it('isolates distinct meetings in the same zone and strictly binds cross-instance invitations', async () => {
  const server = await boot()
  const [alice, bob, carol, outsider] = await Promise.all([
    server.session('Alice'), server.session('Bob'), server.session('Carol'), server.session('Outsider'),
  ])
  const [left, right, lobby] = await Promise.all([
    server.join(alice, { zoneId, createMeeting: true }),
    server.join(bob, { zoneId, createMeeting: true }), server.join(carol),
  ])
  expect(left.ticket.meetingId).not.toBe(right.ticket.meetingId)
  expect(left.room.roomId).not.toBe(right.room.roomId)
  expect((await server.request(carol, { zoneId })).status).toBe(401)
  expect((await server.request(carol, { meetingId: left.ticket.meetingId })).status).toBe(401)

  const invitation = await invite(left, carol, lobby)
  expect(invitation.meetingId).toBe(left.ticket.meetingId)
  expect(right.invitations).toEqual([])
  expect((await server.request(outsider, invitation)).status).toBe(401)
  expect((await server.request(carol, { ...invitation, meetingId: right.ticket.meetingId })).status).toBe(401)
  const responses = await Promise.all([server.request(carol, invitation), server.request(carol, invitation)])
  expect(responses.map(({ status }) => status).sort()).toEqual([200, 401])
  const approved = responses.find(({ status }) => status === 200)
  if (!approved) throw new Error('no invitation reservation issued')
  const member = await server.connect(await approved.json() as JoinResult)
  await expect.poll(() => member.avatar(alice.sessionId)).toBeDefined()
  await expect.poll(() => left.avatar(carol.sessionId)).toBeDefined()
  await expect.poll(() => right.avatar(bob.sessionId)).toBeDefined()
  expect(member.avatar(bob.sessionId)).toBeUndefined()
  expect(right.avatar(alice.sessionId)).toBeUndefined()
  expect(right.avatar(carol.sessionId)).toBeUndefined()
  member.send({ type: 'invite', targetId: bob.sessionId, zoneId })
  await waitForMessage(member, 'rejected')
  expect(member.messages).toContainEqual({ type: 'rejected', reason: 'auth' })
  expect(right.invitations).toEqual([])

  await member.room.leave()
  expect((await server.request(carol, invitation)).status).toBe(401)
})

it('rejects a full meeting with a retry delay, then admits the same invitation and releases its exclusive seat', async () => {
  const instance = { ...capacity.instance, softLimit: 2, hardLimit: 2 }
  const server = await boot({ ...SYNTHETIC_WORLD, capacity: { ...capacity, instance } })
  const [alice, guest, next] = await Promise.all([server.session(), server.session(), server.session()])
  const [host, lobby, nextLobby] = await Promise.all([
    server.join(alice, { zoneId, createMeeting: true }), server.join(guest), server.join(next),
  ])
  const attendee = await server.join(guest, await invite(host, guest, lobby))
  attendee.send({ type: 'seat', seatId })
  await expect.poll(() => host.avatar(guest.sessionId)?.seatId).toBe(seatId)
  host.send({ type: 'seat', seatId })
  await waitForMessage(host, 'rejected')
  expect(host.messages).toContainEqual({ type: 'rejected', reason: 'invalid' })
  expect(host.avatar(alice.sessionId)?.seatId).toBe('')

  const retry = await invite(host, next, nextLobby)
  const full = await server.request(next, retry)
  expect(full.status).toBe(503)
  expect(full.headers.get('retry-after')).toBe('1')
  expect(await full.json()).toEqual({ type: 'rejected', reason: 'capacity', retryAfterMs: 1000 })

  await attendee.room.leave()
  await expect.poll(() => host.avatar(guest.sessionId)).toBeUndefined()
  const newcomer = await server.join(next, retry)
  expect(newcomer.room.roomId).toBe(host.room.roomId)
  host.send({ type: 'seat', seatId })
  await expect.poll(() => newcomer.avatar(alice.sessionId)?.seatId).toBe(seatId)
  host.send({ type: 'seat', seatId: null })
  await expect.poll(() => newcomer.avatar(alice.sessionId)?.seatId).toBe('')
})

it('issues a portal travel reservation only for a projected portal out of the current zone', async () => {
  const server = await boot()
  const guest = await server.session()
  const lobby = await server.join(guest)
  lobby.send({ type: 'travel', portalId: 'lobby-to-service-a' })
  await waitForMessage(lobby, 'rejected')
  expect(lobby.travelSeats).toEqual([])
  lobby.send({ type: 'travel', portalId: 'lobby-to-gallery-a' })
  await expect.poll(() => lobby.travelSeats.length).toBe(1)
  const [ticket] = lobby.travelSeats
  expect(lobby.messages).toContainEqual({ type: 'redirect', instanceId: ticket.reservation.roomId, reason: 'travel' })
  expect(ticket.zoneId).toBe('gallery-a')
  const gallery = await server.connect(ticket)
  await expect.poll(() => gallery.avatar(guest.sessionId)?.x).toBe(20)
  gallery.send({ type: 'travel', portalId: 'lobby-to-gallery-a' })
  await waitForMessage(gallery, 'rejected')
  expect(gallery.travelSeats).toEqual([])
})

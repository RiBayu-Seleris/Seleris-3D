import { describe, expect, it } from 'vitest'
import { MemoryInvitations, MemoryPresence } from '../src/storage.ts'

const grant = { meetingId: 'meeting', zoneId: 'zone', targetId: 'target', fromSessionId: 'host', expiresAt: 200 }

describe('MemoryInvitations', () => {
  it('gives exactly one winner to concurrent consumes of one invitation', async () => {
    const invitations = new MemoryInvitations()
    const { invitationId } = await invitations.issue(grant)
    const outcomes = await Promise.all(Array.from({ length: 20 }, async () => {
      await Promise.resolve()
      return invitations.consume(invitationId, grant.targetId, grant.meetingId, 100)
    }))
    expect(outcomes.filter(Boolean)).toHaveLength(1)
    expect(await invitations.isValid(invitationId, grant.targetId, grant.meetingId, 100)).toBe(false)
  })

  it('binds the invitation to its recipient and meeting and rejects it at expiration', async () => {
    const invitations = new MemoryInvitations()
    const { invitationId } = await invitations.issue(grant)
    expect(await invitations.consume(invitationId, 'other', grant.meetingId, 100)).toBe(false)
    expect(await invitations.consume(invitationId, grant.targetId, 'other', 100)).toBe(false)
    expect(await invitations.isValid(invitationId, grant.targetId, grant.meetingId, 199)).toBe(true)
    expect(await invitations.consume(invitationId, grant.targetId, grant.meetingId, 200)).toBe(false)
  })
})

describe('MemoryPresence', () => {
  it('ignores stale leaves after replacement and expires disconnected locations', async () => {
    const presence = new MemoryPresence()
    const first = { zoneId: 'lobby', instanceId: 'first', connectionId: 'old' }
    const second = { zoneId: 'meeting', instanceId: 'second', connectionId: 'new', meetingId: 'meeting-id' }
    await presence.activate('guest', first)
    expect(await presence.activate('guest', second)).toEqual(first)
    await presence.leave('guest', 'old')
    expect(await presence.get('guest', 99)).toEqual(second)
    await presence.leave('guest', 'new', 100)
    expect(await presence.get('guest', 99)).toEqual({ ...second, reconnectUntil: 100 })
    expect(await presence.get('guest', 100)).toBeUndefined()
  })
})

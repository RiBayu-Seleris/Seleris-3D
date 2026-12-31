import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { sanitizeName, SessionTokens, sessionTokens } from '../src/sessions.ts'

describe('SessionTokens', () => {
  it('sanitizes names, signs claims and refreshes the same guest identity', () => {
    let now = 1000
    const issuer = new SessionTokens(randomBytes(32), () => now)
    const first = issuer.issue(' \u202e <b> José </b>\t ')
    expect(first.displayName).toBe('b José b')
    const claims = issuer.verify(first.token)
    expect(claims).toEqual({ sessionId: first.sessionId, displayName: first.displayName, expiresAt: first.expiresAt })
    now += 1
    const refreshed = issuer.issue('Ignored', claims)
    expect(refreshed.sessionId).toBe(first.sessionId)
    expect(refreshed.displayName).toBe(first.displayName)
    expect(refreshed.expiresAt).toBeGreaterThan(first.expiresAt)
    expect(sanitizeName('..<>&')).toBe('Guest')
    expect(Array.from(sanitizeName('é'.repeat(40)))).toHaveLength(32)
  })

  it('rejects altered claims, alternate signatures, other keys and expired tokens', () => {
    let now = 1000
    const issuer = new SessionTokens(randomBytes(32), () => now)
    const { token, expiresAt } = issuer.issue('Guest')
    const [claims, signature] = token.split('.')
    const altered = (claims[0] === 'a' ? 'b' : 'a') + claims.slice(1)
    expect(issuer.verify(`${altered}.${signature}`)).toBeUndefined()
    expect(issuer.verify(`${claims}.${signature}=`)).toBeUndefined()
    expect(new SessionTokens(randomBytes(32), () => now).verify(token)).toBeUndefined()
    now = expiresAt
    expect(issuer.verify(token)).toBeUndefined()
  })

  it('requires a strong configured key in production and uses independent development keys', () => {
    expect(() => sessionTokens({ NODE_ENV: 'production' })).toThrow('SESSION_SECRET')
    expect(() => new SessionTokens(randomBytes(16))).toThrow('at least 32 bytes')
    const token = sessionTokens({}).issue('Guest').token
    expect(sessionTokens({}).verify(token)).toBeUndefined()
  })
})

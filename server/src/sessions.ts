import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { objectValue } from './config.ts'

const SESSION_TTL_MS = 5 * 60_000
const TOKEN_PATTERN = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export interface Guest {
  sessionId: string
  displayName: string
}

export interface GuestClaims extends Guest {
  expiresAt: number
}

export function sanitizeName(input: unknown): string {
  if (typeof input !== 'string') return 'Guest'
  const clean = input.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, ' ').replace(/ +/g, ' ').trim()
  const name = Array.from(clean).slice(0, 32).join('').trim()
  return /[\p{L}\p{N}]/u.test(name) ? name : 'Guest'
}

export class SessionTokens {
  constructor(private readonly secret: Buffer, private readonly now = Date.now) {
    if (secret.length < 32) throw new Error('SESSION_SECRET requires at least 32 bytes')
  }

  issue(displayName: unknown, existing?: Guest): GuestClaims & { token: string } {
    const claims = {
      sessionId: existing?.sessionId ?? randomUUID(),
      displayName: existing?.displayName ?? sanitizeName(displayName),
      expiresAt: this.now() + SESSION_TTL_MS,
    }
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
    return { ...claims, token: `${payload}.${this.sign(payload).toString('base64url')}` }
  }

  verify(token: unknown): GuestClaims | undefined {
    if (typeof token !== 'string' || token.length > 1024) return
    const match = TOKEN_PATTERN.exec(token)
    if (!match || match[0] !== token) return
    const [, payload, signature] = match
    const bytes = Buffer.from(signature, 'base64url')
    if (bytes.toString('base64url') !== signature || !timingSafeEqual(this.sign(payload), bytes)) return

    try {
      const claims = objectValue(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')))
      if (!claims) return
      const { sessionId, displayName, expiresAt } = claims
      if (typeof sessionId !== 'string' || !UUID_PATTERN.test(sessionId) || typeof displayName !== 'string'
        || sanitizeName(displayName) !== displayName || typeof expiresAt !== 'number'
        || !Number.isSafeInteger(expiresAt) || expiresAt <= this.now()) return
      return { sessionId, displayName, expiresAt }
    } catch {
      return
    }
  }

  private sign(payload: string): Buffer {
    return createHmac('sha256', this.secret).update(payload).digest()
  }
}

export function sessionTokens(env: NodeJS.ProcessEnv): SessionTokens {
  if (env.SESSION_SECRET !== undefined) return new SessionTokens(Buffer.from(env.SESSION_SECRET, 'utf8'))
  if (env.NODE_ENV === 'production') throw new Error('SESSION_SECRET is required in production')
  return new SessionTokens(randomBytes(32))
}

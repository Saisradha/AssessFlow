import { createHmac, timingSafeEqual } from 'node:crypto'

function signature(payload: string) {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is required')
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function issueSession(role: string, id: string) {
  const payload = [role, id, Date.now() + 8 * 3600000].join('.')
  return payload + '.' + signature(payload)
}

export function readSession(value: string | undefined, role: string) {
  if (!value) return null
  const [kind, id, expiry, mac, ...extra] = value.split('.')
  if (extra.length || kind !== role || !id || !mac || !(Number(expiry) > Date.now())) return null
  const expected = Buffer.from(signature([kind, id, expiry].join('.')))
  const actual = Buffer.from(mac)
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? id : null
}

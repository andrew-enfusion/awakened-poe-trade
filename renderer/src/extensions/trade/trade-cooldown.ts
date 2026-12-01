function retryAfterMillis (value: string | null, now: number) {
  const delay = value?.trim() ?? ''
  if (/^\d+$/.test(delay)) return Number(delay) * 1000
  return Date.parse(delay) - now
}

function activeLimitMillis (headers: Headers) {
  const rules = headers.get('x-rate-limit-rules')?.split(',') ?? []
  const delays = rules.map(rule => rule.trim()).filter(rule => /^[a-z0-9-]+$/i.test(rule)).flatMap(rule =>
    (headers.get(`x-rate-limit-${rule}-state`) ?? '').split(',')
      .map(state => Number(state.split(':')[2]) * 1000)
      .filter(Number.isFinite))
  return Math.max(0, ...delays)
}

export function createTradeCooldown (now = Date.now) {
  let blockedUntil = 0
  return {
    record (headers: Headers, fallbackSeconds: number) {
      const current = now()
      const retryAfter = retryAfterMillis(headers.get('retry-after'), current)
      const delay = Math.max(Number.isFinite(retryAfter) ? retryAfter : 0, activeLimitMillis(headers))
      blockedUntil = Math.max(blockedUntil, current + (delay || fallbackSeconds * 1000))
    },
    assertReady () {
      const remaining = Math.ceil((blockedUntil - now()) / 1000)
      if (remaining > 0) {
        throw new Error(`Trade rate limit reached. Retry after ${remaining} ${remaining === 1 ? 'second' : 'seconds'}.`)
      }
    }
  }
}

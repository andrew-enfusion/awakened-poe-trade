import assert from 'node:assert/strict'
import test from 'node:test'
import { createTradeCooldown } from '../../../src/extensions/trade/trade-cooldown.ts'

test('waits for the longest server cooldown across account and IP rules', () => {
  let clock = 1_000
  const cooldown = createTradeCooldown(() => clock)
  cooldown.record(new Headers({
    'retry-after': '10',
    'x-rate-limit-rules': 'account, ip',
    'x-rate-limit-account-state': '7:10:12,20:60:0',
    'x-rate-limit-ip-state': '5:50:15'
  }), 5)

  assert.throws(() => cooldown.assertReady(), /Retry after 15 seconds/)
  clock += 14_999
  assert.throws(() => cooldown.assertReady(), /Retry after 1 second\./)
  clock += 1
  assert.doesNotThrow(() => cooldown.assertReady())
})

test('accepts HTTP dates and a shorter later response cannot lift the cooldown', () => {
  let clock = Date.UTC(2026, 0, 1)
  const cooldown = createTradeCooldown(() => clock)
  cooldown.record(new Headers({ 'retry-after': new Date(clock + 60_000).toUTCString() }), 5)
  clock += 5_000
  cooldown.record(new Headers({ 'retry-after': '2' }), 5)

  assert.throws(() => cooldown.assertReady(), /Retry after 55 seconds/)
  clock += 55_000
  assert.doesNotThrow(() => cooldown.assertReady())
})

test('uses the existing limiter window when the server sends no usable delay', () => {
  const cooldown = createTradeCooldown(() => 1_000)
  cooldown.record(new Headers({ 'retry-after': 'invalid value' }), 5)
  assert.throws(() => cooldown.assertReady(), /Retry after 5 seconds/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../lib/index.js'

test('iac pre-execute block includes setup-hint remediation', () => {
  let hook: ((event: { toolName?: string; args?: { command?: string } }) => void) | undefined

  apply({
    tools: { register: () => () => {} },
    on: (ev: string, fn: (...args: any[]) => unknown) => {
      if (ev === 'tools/pre-execute') hook = fn as typeof hook
      return () => {}
    },
  })

  assert.ok(hook, 'tools/pre-execute hook should be registered')
  assert.throws(
    () => hook?.({ toolName: 'iac_apply' }),
    (err: Error) => {
      assert.match(err.message, /E_IAC_READONLY_BLOCKED/)
      assert.match(err.message, /G5 read-only violation/)
      return true
    },
  )
})

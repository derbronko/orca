import { describe, expect, it } from 'vitest'
import type { AgentSessionRecord } from '../../../../shared/agent-session/lifecycle/agent-session-record'
import { pinAgentSessionRecordAccount } from './agent-session-record-account-pin'

const home = { variable: 'CLAUDE_CONFIG_DIR', path: '/work' } as const

function record(overrides: Record<string, unknown>): AgentSessionRecord {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
  return {
    provider: 'claude',
    accountHome: { variable: 'CLAUDE_CONFIG_DIR', path: '/old' },
    location: { executionHostId: 'local', wslDistro: null },
    updatedAt: 1,
    ...overrides
  } as never
}

describe('pinning a record to an account', () => {
  it('pins a Claude chat on this computer', () => {
    const next = pinAgentSessionRecordAccount(record({}), {
      accountPin: { version: 1, accountId: 'work' },
      accountHome: home,
      now: 2
    })

    expect(next).toMatchObject({ accountPin: { accountId: 'work' }, accountHome: home })
  })

  it('leaves a chat alone that switched to another agent after the check', () => {
    const codex = record({ provider: 'codex' })

    expect(
      pinAgentSessionRecordAccount(codex, {
        accountPin: { version: 1, accountId: 'work' },
        accountHome: home,
        now: 2
      })
    ).toBe(codex)
  })

  it('leaves a chat on another host or in WSL alone', () => {
    for (const location of [
      { executionHostId: 'ssh-1', wslDistro: null },
      { executionHostId: 'local', wslDistro: 'Ubuntu' }
    ]) {
      const other = record({ location })

      expect(
        pinAgentSessionRecordAccount(other, {
          accountPin: { version: 1, accountId: 'work' },
          accountHome: home,
          now: 2
        })
      ).toBe(other)
    }
  })

  it('releases the pin and keeps the home', () => {
    const pinned = record({ accountPin: { version: 1, accountId: 'work' } })

    const next = pinAgentSessionRecordAccount(pinned, {
      accountPin: null,
      accountHome: pinned.accountHome,
      now: 3
    })

    expect('accountPin' in next).toBe(false)
    expect(next.accountHome).toEqual(pinned.accountHome)
  })
})

import { describe, expect, it } from 'vitest'
import { claudeAccountPin } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import { foundAgentSessionRecord } from './agent-session-record-founding'
import {
  decodePersistedAgentSessionRecord,
  encodeAgentSessionRecord
} from '../../../../shared/agent-session/lifecycle/records/agent-session-record-stored-form'

const identity = {
  sessionId: 'session-pin',
  location: {
    executionHostId: 'local' as const,
    workspaceId: 'repo-1::C:/work',
    workspaceKind: 'git-worktree' as const,
    wslDistro: null
  },
  provider: 'claude',
  accountHome: { variable: 'CLAUDE_CONFIG_DIR' as const, path: 'C:/accounts/a/home' }
}

describe('claude chat account pin', () => {
  it('is carried by a founded record through the stored form', () => {
    const record = foundAgentSessionRecord(
      { ...identity, accountPin: { version: 1, accountId: 'account-a' } },
      { claimKeyId: 'key', now: 1 }
    )

    const restored = decodePersistedAgentSessionRecord(
      JSON.parse(JSON.stringify(encodeAgentSessionRecord(record)))
    )

    expect(claudeAccountPin(restored.record)).toEqual({ version: 1, accountId: 'account-a' })
  })

  it('keeps System default (null) distinct from an unpinned chat', () => {
    expect(
      claudeAccountPin({ provider: 'claude', accountPin: { version: 1, accountId: null } })
    ).toEqual({ version: 1, accountId: null })
    expect(claudeAccountPin({ provider: 'claude' })).toBeNull()
  })

  it('reads a malformed or foreign-agent pin as unpinned', () => {
    expect(claudeAccountPin({ provider: 'claude', accountPin: { accountId: '../x' } })).toBeNull()
    expect(
      claudeAccountPin({ provider: 'claude', accountPin: { version: 1, accountId: '../x' } })
    ).toBeNull()
    expect(
      claudeAccountPin({ provider: 'codex', accountPin: { version: 1, accountId: 'account-a' } })
    ).toBeNull()
  })
})

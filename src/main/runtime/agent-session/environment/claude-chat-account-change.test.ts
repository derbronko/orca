import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AgentSessionRecord } from '../../../../shared/agent-session/lifecycle/agent-session-record'
import { ClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-router'
import { installClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-installed-router'
import { applyAgentSessionRecordCommand } from '../records/agent-session-record-command'
import {
  claudeChatAccount,
  followClaudeAccountSelection,
  setClaudeChatAccount
} from './claude-chat-account-change'

describe("changing one chat's Claude account", () => {
  let root = ''
  let router: ClaudeProfileRouter
  let record: AgentSessionRecord
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
  const store = {
    getRecord: () => record,
    updateRecord: async (_id: string, command: never) => {
      record = applyAgentSessionRecordCommand(record, command).record
      return record
    }
  } as never

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claude-chat-account-'))
    router = new ClaudeProfileRouter({
      getSettings: () => ({
        // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
        claudeManagedAccounts: [
          { id: 'work', email: 'a@example.com' },
          { id: 'other', email: 'b@example.com' }
        ] as never,
        activeClaudeManagedAccountId: null,
        activeClaudeManagedAccountIdsByRuntime: undefined,
        agentStatusHooksEnabled: false,
        disabledTuiAgents: []
      }),
      dataRoot: join(root, 'data'),
      userHome: join(root, 'home'),
      env: {},
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
      runSetup: async () => ({ outcome: 'prepared', warnings: [] }) as never
    })
    installClaudeProfileRouter(router)
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
    record = {
      provider: 'claude',
      providerHandleChain: [],
      accountHome: { variable: 'CLAUDE_CONFIG_DIR', path: '/old' },
      location: { executionHostId: 'local', wslDistro: null }
    } as never
  })

  afterEach(() => {
    installClaudeProfileRouter(undefined)
    rmSync(root, { recursive: true, force: true })
  })

  it('writes the pin and the home together', async () => {
    await setClaudeChatAccount(store, 'chat', 'work')

    expect(record.accountPin).toEqual({ version: 1, accountId: 'work' })
    expect(record.accountHome).toMatchObject({ path: router.accountHome('work') })
    expect(claudeChatAccount(store, 'chat')).toEqual({ accountId: 'work' })
  })

  it('accepts System default', async () => {
    await setClaudeChatAccount(store, 'chat', null)

    expect(record.accountPin).toEqual({ version: 1, accountId: null })
  })

  it('follows the host selection again once released, keeping the home it has', async () => {
    await setClaudeChatAccount(store, 'chat', 'work')

    await followClaudeAccountSelection(store, 'chat')

    expect(claudeChatAccount(store, 'chat')).toBeNull()
    expect(record.accountPin).toBeUndefined()
    expect(record.accountHome).toMatchObject({ path: router.accountHome('work') })
  })

  it('refuses an unknown account and keeps the chat as it was', async () => {
    await expect(setClaudeChatAccount(store, 'chat', 'gone')).rejects.toThrow()

    expect(record.accountPin).toBeUndefined()
    expect(record.accountHome).toMatchObject({ path: '/old' })
  })

  describe('a chat that has history', () => {
    const withHistory = (home: string): AgentSessionRecord => ({
      ...record,
      accountHome: { variable: 'CLAUDE_CONFIG_DIR', path: home },
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: only the chain's length is read
      providerHandleChain: [{}] as never
    })

    it('moves when both accounts share one projects folder', async () => {
      const shared = join(root, 'shared')
      mkdirSync(shared, { recursive: true })
      for (const id of ['work', 'other']) {
        mkdirSync(router.accountHome(id), { recursive: true })
        symlinkSync(shared, join(router.accountHome(id), 'projects'), 'junction')
      }
      record = withHistory(router.accountHome('other'))

      await setClaudeChatAccount(store, 'chat', 'work')

      expect(record.accountPin).toEqual({ version: 1, accountId: 'work' })
    })

    it('refuses when the new account would not find the history', async () => {
      for (const id of ['work', 'other']) {
        mkdirSync(join(router.accountHome(id), 'projects'), { recursive: true })
      }
      record = withHistory(router.accountHome('other'))

      await expect(setClaudeChatAccount(store, 'chat', 'work')).rejects.toThrow(/history/)

      expect(record.accountPin).toBeUndefined()
    })
  })

  it('refuses a chat that runs on another host', async () => {
    record = { ...record, location: { ...record.location, wslDistro: 'Ubuntu' } }

    await expect(setClaudeChatAccount(store, 'chat', 'work')).rejects.toThrow()
  })
})

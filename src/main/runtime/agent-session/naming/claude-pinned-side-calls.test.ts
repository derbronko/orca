import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-router'
import { installClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-installed-router'
import { prepareLocalCommitMessageAgentEnv } from '../../../text-generation/execution/commit-message-agent-environment'
import { assignedClaudeAccountPin } from '../environment/claude-account-pin-founding'
import { chatNamingAgentTarget } from './structured-chat-naming-agent-launch'

// These runs send the customer's prompt or diff, so they must not reach another account.
describe('Claude work next to a pinned chat', () => {
  let root = ''
  let router: ClaudeProfileRouter

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claude-pin-side-'))
    router = new ClaudeProfileRouter({
      getSettings: () => ({
        // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
        claudeManagedAccounts: [
          { id: 'pinned', email: 'a@example.com' },
          { id: 'selected', email: 'b@example.com' }
        ] as never,
        activeClaudeManagedAccountId: 'selected',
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
    mkdirSync(router.accountHome('selected'), { recursive: true })
    installClaudeProfileRouter(router)
  })

  afterEach(() => {
    installClaudeProfileRouter(undefined)
    rmSync(root, { recursive: true, force: true })
  })

  it("names the chat on the chat's account", async () => {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
    const record = {
      provider: 'claude',
      accountPin: { version: 1, accountId: 'pinned' },
      accountHome: { variable: 'CLAUDE_CONFIG_DIR', path: router.accountHome('pinned') }
    } as never

    const target = await chatNamingAgentTarget(
      record,
      root,
      async () => ({ CLAUDE_CONFIG_DIR: router.accountHome('selected') }),
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
      {} as never
    )

    expect(target.kind === 'local' && target.env?.CLAUDE_CONFIG_DIR).toBe(
      router.accountHome('pinned')
    )
  })

  it("writes workspace texts on the workspace's account", async () => {
    const pin = assignedClaudeAccountPin(
      { claudeAccountAssignments: { 'project:repo-1': 'pinned' } },
      'repo-1::/work/tree'
    )
    const selected = router.accountHome('selected')

    const prepared = await prepareLocalCommitMessageAgentEnv(
      'claude',
      {
        // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
        prepareForClaudeLaunch: async () => ({ envPatch: { CLAUDE_CONFIG_DIR: selected } }) as never
      },
      undefined,
      pin
    )

    expect(prepared.ok && prepared.env?.CLAUDE_CONFIG_DIR).toBe(router.accountHome('pinned'))
  })

  it('leaves an unassigned workspace on the selection, even when chats keep their account', () => {
    expect(
      assignedClaudeAccountPin({ claudeChatsKeepAccount: true }, 'repo-1::/work/tree')
    ).toBeNull()
  })
})

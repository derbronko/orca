import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ClaudeProfileRouter } from './claude-profile-router'
import { claudePinnedHome } from './claude-pinned-account-home'

describe('claudePinnedHome', () => {
  let root = ''
  let router: ClaudeProfileRouter

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claude-pin-'))
    router = new ClaudeProfileRouter({
      getSettings: () => ({
        // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
        claudeManagedAccounts: [
          { id: 'account-a', email: 'a@example.com', managedAuthPath: join(root, 'a') }
        ] as never,
        // Another account is selected: a pin must never read it.
        activeClaudeManagedAccountId: 'account-b',
        activeClaudeManagedAccountIdsByRuntime: undefined,
        agentStatusHooksEnabled: false,
        disabledTuiAgents: []
      }),
      dataRoot: join(root, 'data'),
      userHome: join(root, 'home'),
      env: {}
    })
  })

  afterEach(() => rmSync(root, { recursive: true, force: true }))

  it('runs System default in the system folder', () => {
    expect(claudePinnedHome(router, { version: 1, accountId: null })).toEqual({
      home: join(root, 'home', '.claude'),
      accountId: null
    })
  })

  it('runs a saved account in its own folder', () => {
    expect(claudePinnedHome(router, { version: 1, accountId: 'account-a' })).toEqual({
      home: router.accountHome('account-a'),
      accountId: 'account-a'
    })
  })

  it('runs an account that System default already covers in the system folder', () => {
    mkdirSync(join(root, 'home'), { recursive: true })
    writeFileSync(
      join(root, 'home', '.claude.json'),
      JSON.stringify({ oauthAccount: { emailAddress: 'a@example.com' } })
    )

    expect(claudePinnedHome(router, { version: 1, accountId: 'account-a' })).toEqual({
      home: join(root, 'home', '.claude'),
      accountId: null
    })
  })

  it('refuses a removed account instead of using another one', () => {
    expect(() => claudePinnedHome(router, { version: 1, accountId: 'removed' })).toThrow()
  })
})

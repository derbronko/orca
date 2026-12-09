import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-router'
import { claudePinnedHome } from '../../../claude-accounts/profiles/routing/claude-pinned-account-home'
import { prepareClaudeLaunchAccount } from './claude-launch-account'

describe('a pinned Claude launch', () => {
  let root = ''
  let router: ClaudeProfileRouter

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'claude-pin-launch-'))
    router = new ClaudeProfileRouter({
      getSettings: () => ({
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
      // The real setup runs in a worker thread and installs hooks; the folder is all a launch needs.
      runSetup: async () => ({ outcome: 'prepared', warnings: [] }) as never
    })
    // The selected account is ready, so a fallback to it would succeed instead of failing.
    mkdirSync(router.accountHome('selected'), { recursive: true })
  })

  afterEach(() => rmSync(root, { recursive: true, force: true }))

  it('runs the pinned account, not the selected one, in the folder the host check expects', async () => {
    const pin = { version: 1 as const, accountId: 'pinned' }
    const env: Record<string, string> = {}

    const recipe = await prepareClaudeLaunchAccount(router, env, '/ignored', false, pin)

    expect(recipe).toEqual({
      route: 'managed',
      accountId: 'pinned',
      home: claudePinnedHome(router, pin).home
    })
    expect(env.CLAUDE_CONFIG_DIR).toBe(recipe.home)
    expect(env.ORCA_CLAUDE_PROFILE_POINTER).toBeUndefined()
  })

  it('gives a System default pin nothing of the selection', async () => {
    const env: Record<string, string> = {
      CLAUDE_CONFIG_DIR: router.accountHome('selected'),
      ORCA_CLAUDE_INJECTED_CONFIG_DIR: router.accountHome('selected'),
      ORCA_CLAUDE_PROFILE_POINTER: router.pointerPath
    }

    const recipe = await prepareClaudeLaunchAccount(router, env, '/ignored', false, {
      version: 1,
      accountId: null
    })

    expect(recipe).toMatchObject({ route: 'system', home: join(root, 'home', '.claude') })
    expect(env).toEqual({})
  })

  it('refuses a removed account', async () => {
    await expect(
      prepareClaudeLaunchAccount(router, {}, '/ignored', false, {
        version: 1,
        accountId: 'removed'
      })
    ).rejects.toThrow()
  })
})

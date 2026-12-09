import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-router'
import { claudePinnedHome } from '../../../claude-accounts/profiles/routing/claude-pinned-account-home'
import { prepareClaudeLaunchAccount, withClaudeLaunchAccountPin } from './claude-launch-account'

describe('a pinned Claude launch', () => {
  let root = ''
  let router: ClaudeProfileRouter
  let setup: () => Promise<unknown> = async () => ({ outcome: 'prepared', warnings: [] })

  beforeEach(() => {
    setup = async () => ({ outcome: 'prepared', warnings: [] })
    root = mkdtempSync(join(tmpdir(), 'claude-pin-launch-'))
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
      // The real setup runs in a worker thread and installs hooks; the folder is all a launch needs.
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test fixture supplies only the fields this code reads
      runSetup: () => setup() as never
    })
    // The selected account is ready, so a fallback to it would succeed instead of failing.
    mkdirSync(router.accountHome('selected'), { recursive: true })
  })

  it('starts on a prepared account even when its refresh fails', async () => {
    const pin = { version: 1 as const, accountId: 'pinned' }
    mkdirSync(router.accountHome('pinned'), { recursive: true })
    writeFileSync(join(router.accountHome('pinned'), '..', 'profile.json'), '{}')
    setup = async () => {
      throw new Error('refresh failed')
    }

    await expect(
      prepareClaudeLaunchAccount(router, {}, '/ignored', false, pin)
    ).resolves.toMatchObject({
      route: 'managed',
      accountId: 'pinned'
    })
  })

  it('refuses an account that was never set up when its setup fails, with the typed error', async () => {
    setup = async () => {
      throw new Error('setup failed')
    }

    await expect(
      prepareClaudeLaunchAccount(router, {}, '/ignored', false, { version: 1, accountId: 'pinned' })
    ).rejects.toMatchObject({ reason: 'claudeAccountSetupFailed' })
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

  it('keeps the selection out of the flag check of a pinned chat too', async () => {
    const selected = router.accountHome('selected')
    const env: Record<string, string> = {
      CLAUDE_CONFIG_DIR: selected,
      ORCA_CLAUDE_INJECTED_CONFIG_DIR: selected,
      ORCA_CLAUDE_PROFILE_POINTER: router.pointerPath
    }

    for (const accountId of ['pinned', null]) {
      const probe = await withClaudeLaunchAccountPin(router, env, '/ignored', false, {
        version: 1,
        accountId
      })

      expect(probe.ORCA_CLAUDE_INJECTED_CONFIG_DIR).toBeUndefined()
      expect(probe.ORCA_CLAUDE_PROFILE_POINTER).toBeUndefined()
      expect(probe.CLAUDE_CONFIG_DIR).not.toBe(selected)
    }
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

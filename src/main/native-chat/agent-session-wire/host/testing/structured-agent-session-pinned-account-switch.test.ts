import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import { automaticAccountSwitchAfter } from '../../../../../shared/settings/host-owned-settings'
import { ClaudeProfileRouter } from '../../../../claude-accounts/profiles/routing/claude-profile-router'
import { installClaudeProfileRouter } from '../../../../claude-accounts/profiles/routing/claude-profile-installed-router'
import { claudeStateFile } from '../../../../claude-accounts/sign-in/claude-account-folder'
import {
  MANAGED_ACCOUNT_LANES,
  switchAccountAfterLimit
} from '../../../../providers/accounts/automatic-account-switch'
import type {
  AutomaticSwitchAdapter,
  AutomaticSwitchProvider
} from '../../../../providers/accounts/automatic-switch-adapter'
import {
  HOST_TEST_NOW as NOW,
  HOST_TEST_SESSION as SESSION
} from './structured-agent-session-host-test-data.test-fixture'
import { createQueuedMessageTestRig } from './structured-agent-session-queued-message-rig.test-fixture'
import { eventually } from './structured-agent-session-queued-message-rig-provider.test-fixture'
import { appendUsageLimitedTurn } from './structured-agent-session-usage-limited-turn.test-fixture'

const RESET = NOW + 60 * 60_000

it.each([
  ['an unpinned chat switches the host account', undefined, ['next']],
  ['a pinned chat leaves the host account alone', { version: 1, accountId: 'current' } as const, []]
])('after a usage limit %s', async (_name, accountPin, expected) => {
  const root = await mkdtemp(join(tmpdir(), 'orca-pin-switch-'))
  let settings = getDefaultSettings(root)
  const ids = ['current', 'next']
  settings.claudeManagedAccounts = ids.map((id) => ({
    id,
    email: `${id}@example.test`,
    authMethod: 'subscription-oauth',
    managedAuthPath: '',
    createdAt: NOW,
    lastAuthenticatedAt: NOW,
    updatedAt: NOW
  }))
  settings.activeClaudeManagedAccountId = 'current'
  settings.activeClaudeManagedAccountIdsByRuntime = { host: 'current', wsl: {} }
  settings.providerAccountOrder = { claude: ids }
  const router = new ClaudeProfileRouter({
    getSettings: () => settings,
    dataRoot: root,
    userHome: root,
    env: {}
  })
  const home = { variable: 'CLAUDE_CONFIG_DIR', path: router.accountHome('current') }
  const projects = join(home.path, 'projects')
  const transcriptPath = join(projects, 'test.jsonl')
  const switches: string[] = []
  const now = NOW + 1
  let rig: Awaited<ReturnType<typeof createQueuedMessageTestRig>> | undefined
  try {
    await mkdir(projects, { recursive: true })
    await writeFile(transcriptPath, '{}\n')
    for (const id of ids) {
      const folder = router.accountHome(id)
      await mkdir(folder, { recursive: true })
      await writeFile(
        claudeStateFile(folder, root),
        JSON.stringify({ oauthAccount: { emailAddress: `${id}@example.test` } })
      )
      await writeFile(
        join(folder, '.credentials.json'),
        JSON.stringify({ claudeAiOauth: { accessToken: 'test' } })
      )
      if (id !== 'current') {
        await symlink(projects, join(folder, 'projects'), 'junction')
      }
    }
    installClaudeProfileRouter(router)
    rig = await createQueuedMessageTestRig({
      agent: 'claude',
      attach: { accountHome: home, ...(accountPin ? { accountPin } : {}) },
      acquiredAccountHome: () => home,
      now: () => now,
      usageLimitAutoContinue: {
        isAccountSwitchingEnabled: () => true,
        isEnabled: () => false,
        isWorkspaceAsleep: () => false,
        subscribe: () => () => {},
        automaticSwitchAdapters: new Map<AutomaticSwitchProvider, AutomaticSwitchAdapter>([
          [
            'claude',
            {
              provider: 'claude',
              label: 'Claude',
              after: () => automaticAccountSwitchAfter(settings, 'claude'),
              idle: () => true,
              stateKey: () => '',
              switch: (request) =>
                switchAccountAfterLimit(
                  { ...request, provider: 'claude' },
                  {
                    lane: MANAGED_ACCOUNT_LANES.claude,
                    settings: () => settings,
                    saveState: (patch) => {
                      settings = { ...settings, ...patch }
                    },
                    rateLimits: null,
                    launchEnv: () => ({}),
                    launchHome: async () => home,
                    transcript: async () => transcriptPath,
                    canPrepare: () => true,
                    select: async (id, beforeCommit) => {
                      beforeCommit(() => true)
                      switches.push(id)
                      return { activeAccountId: id }
                    },
                    now: () => now
                  }
                )
            }
          ]
        ])
      }
    })
    const { host: originalHost, store } = rig
    await eventually(() =>
      expect(originalHost.collaboratorsForTests().sessions.get(SESSION)?.child?.phase).toBe('ready')
    )
    await originalHost.setSessionTabVisibility(SESSION, true)
    const { journal } = await originalHost.conversation(SESSION)
    await appendUsageLimitedTurn(journal, {
      resetsAt: RESET,
      fence: store.getRecord(SESSION)!.lease.runtimeFence
    })
    originalHost.usageLimitContinue.dispose()
    await rig.restartHostProcess()
    settings = { ...settings, automaticAccountSwitching: true }

    await rig.host.usageLimitContinue.tick()

    expect(switches).toEqual(expected)
  } finally {
    await rig?.dispose()
    installClaudeProfileRouter(undefined)
    await rm(root, { recursive: true, force: true })
  }
})

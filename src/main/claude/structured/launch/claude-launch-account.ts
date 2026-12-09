import { defaultClaudeConfigDir, claudeConfigDirEnvPatch } from './claude-config-dir-pin'
import type { ClaudeAccountRecipe } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-acquired-account'
import type { ClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-router'
import { applyClaudeEnvPatch } from '../../../claude-accounts/runtime-auth/environment'
import { resolveStructuredClaudeAccountHomePath } from '../../../runtime/agent-session/environment/structured-agent-account-home'
import {
  CLAUDE_INJECTED_CONFIG_DIR_ENV,
  CLAUDE_PROFILE_POINTER_ENV
} from '../../../../shared/agent-accounts/claude/claude-profile-routing'
import type { ClaudeAccountPin } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import { claudePinnedHome } from '../../../claude-accounts/profiles/routing/claude-pinned-account-home'
import { ORCAD_WSL_HOST_ENV } from '../../../../shared/remote-runtime/serve-supervisor/orcad-server-launch-env'
import { isWslGuestProcessAsync } from '../../../wsl/filesystem/wsl-guest-windows-drive-path'

/** A WSL host has no local router; its desktop sends the profile pointer for every account choice. */
export async function followsDesktopClaudeSelection(
  overlay: Record<string, string> | undefined,
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform
): Promise<boolean> {
  return (
    Boolean(overlay?.[CLAUDE_PROFILE_POINTER_ENV]) &&
    env[ORCAD_WSL_HOST_ENV] === '1' &&
    (await isWslGuestProcessAsync(env, platform))
  )
}

/** System default keeps only the user's own CLAUDE_CONFIG_DIR: naming the default folder would
 *  change the CLI's Keychain identity. */
function ownConfigDirEnv(router: ClaudeProfileRouter): { CLAUDE_CONFIG_DIR?: string } {
  const own = router.userConfigDir()
  return own ? { CLAUDE_CONFIG_DIR: own } : {}
}

/** Runs a pinned chat on its own account; nothing of the host selection reaches the process. */
async function preparePinnedLaunchAccount(
  router: ClaudeProfileRouter,
  env: Record<string, string>,
  pin: ClaudeAccountPin
): Promise<ClaudeAccountRecipe> {
  const { home, accountId } = claudePinnedHome(router, pin)
  // System default points where the login shell says; ask only once that is known.
  await (accountId ? router.prepareAccountForLaunch(accountId) : router.envReady)
  delete env[CLAUDE_PROFILE_POINTER_ENV]
  delete env[CLAUDE_INJECTED_CONFIG_DIR_ENV]
  delete env.CLAUDE_CONFIG_DIR
  if (accountId) {
    applyClaudeEnvPatch(env, { CLAUDE_CONFIG_DIR: home, [CLAUDE_INJECTED_CONFIG_DIR_ENV]: home })
    return { route: 'managed', accountId, home }
  }
  Object.assign(env, ownConfigDirEnv(router))
  return { route: 'system', home, configDir: env.CLAUDE_CONFIG_DIR ?? null }
}

/** The account a launch runs under is the chat's pin, else the current selection; the receipt
 *  records what it used. */
export async function prepareClaudeLaunchAccount(
  router: ClaudeProfileRouter | undefined,
  env: Record<string, string>,
  recordHome: string,
  followDesktopSelection = false,
  pin: ClaudeAccountPin | null = null
): Promise<ClaudeAccountRecipe> {
  if (router && pin) {
    return preparePinnedLaunchAccount(router, env, pin)
  }
  if (!router) {
    const home = followDesktopSelection ? defaultClaudeConfigDir(env) : recordHome
    return { route: 'system', home, configDir: env.CLAUDE_CONFIG_DIR ?? null }
  }
  const preparation = await router.prepareLaunch()
  const home =
    preparation.provenance === 'system'
      ? await resolveStructuredClaudeAccountHomePath({
          launchEnv: env,
          wslDistro: null,
          getClaudeConfigDirectory: () => router.systemDefaultHome()
        })
      : preparation.configDir
  applyClaudeEnvPatch(env, preparation.envPatch)
  return preparation.provenance.startsWith('profile:')
    ? { route: 'managed', accountId: preparation.provenance.slice('profile:'.length), home }
    : { route: 'system', home, configDir: env.CLAUDE_CONFIG_DIR ?? null }
}

/** Pins the account a launch would run under now, without preparing its folder: managed settings
 *  can refuse flags per account, so flag checks must ask as that account. */
export async function withClaudeLaunchAccountPin(
  router: ClaudeProfileRouter | undefined,
  env: Record<string, string>,
  recordHome: string,
  followDesktopSelection = false,
  pin: ClaudeAccountPin | null = null
): Promise<Record<string, string>> {
  if (router && pin) {
    const { home, accountId } = claudePinnedHome(router, pin)
    // The same keys the launch drops: a wrapper command that reads the pointer would otherwise
    // probe as the selected account.
    const {
      CLAUDE_CONFIG_DIR: _selected,
      [CLAUDE_PROFILE_POINTER_ENV]: _pointer,
      [CLAUDE_INJECTED_CONFIG_DIR_ENV]: _injected,
      ...rest
    } = env
    return { ...rest, ...(accountId ? { CLAUDE_CONFIG_DIR: home } : ownConfigDirEnv(router)) }
  }
  const home = router
    ? await resolveStructuredClaudeAccountHomePath({
        launchEnv: env,
        wslDistro: null,
        purpose: 'identity',
        getClaudeConfigDirectory: () => router.systemDefaultHome()
      })
    : followDesktopSelection
      ? defaultClaudeConfigDir(env)
      : recordHome
  return { ...env, ...claudeConfigDirEnvPatch(home, { env }) }
}

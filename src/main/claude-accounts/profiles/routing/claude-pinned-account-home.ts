import type { ClaudeAccountPin } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import { claudeProfileMissing } from './claude-profile-launch-errors'
import type { ClaudeProfileRouter } from './claude-profile-router'

/** Where a pinned chat runs. The launch and the "is this agent on the right account" check both
 *  use this, so their folder strings match and an agent is never replaced in a loop.
 *  `accountId` is null when the run uses System default. */
export function claudePinnedHome(
  router: Pick<
    ClaudeProfileRouter,
    'savedAccount' | 'coveredBySystemDefault' | 'accountHome' | 'systemDefaultHome'
  >,
  pin: ClaudeAccountPin
): { home: string; accountId: string | null } {
  const { accountId } = pin
  if (accountId === null) {
    return { home: router.systemDefaultHome(), accountId: null }
  }
  // Never fall back from a removed account: that would run, and bill, another one.
  if (!router.savedAccount(accountId)) {
    throw claudeProfileMissing()
  }
  return router.coveredBySystemDefault(accountId)
    ? { home: router.systemDefaultHome(), accountId: null }
    : { home: router.accountHome(accountId), accountId }
}

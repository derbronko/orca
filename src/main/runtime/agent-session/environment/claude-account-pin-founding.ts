import {
  parseClaudeAccountPin,
  type ClaudeAccountPin
} from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import type { AgentSessionExecutionLocation } from '../../../../shared/agent-session/lifecycle/agent-session-record'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import {
  CLAUDE_SYSTEM_DEFAULT_ASSIGNMENT,
  claudeAssignmentProjectKey,
  claudeAssignmentWorkspaceKey
} from '../../../../shared/agent-accounts/claude/claude-account-assignment'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import { parseWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { getRepoIdFromWorktreeId } from '../../../../shared/worktree/id'
import { getSelectedClaudeAccountIdForTarget } from '../../../claude-accounts/selection/runtime-selection'
import { agentSessionAccountHome } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-home'
import { getClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-installed-router'
import { claudePinnedHome } from '../../../claude-accounts/profiles/routing/claude-pinned-account-home'
import { CLAUDE_STRUCTURED_AGENT } from '../../../claude/structured/claude-structured-agent-definition'

type FoundingSettings = Partial<
  Pick<
    GlobalSettings,
    | 'activeClaudeManagedAccountId'
    | 'activeClaudeManagedAccountIdsByRuntime'
    | 'claudeChatsKeepAccount'
    | 'claudeAccountAssignments'
  >
>

/** The account assigned to a workspace, else to its project; null when neither is assigned. */
export function assignedClaudeAccountPin(
  settings: FoundingSettings,
  workspaceId: string
): ClaudeAccountPin | null {
  const assignments = settings.claudeAccountAssignments ?? {}
  const assigned =
    assignments[claudeAssignmentWorkspaceKey(workspaceId)] ??
    // A folder workspace belongs to no project.
    (parseWorkspaceKey(workspaceId)?.type === 'folder'
      ? undefined
      : assignments[claudeAssignmentProjectKey(getRepoIdFromWorktreeId(workspaceId))])
  return assigned === undefined
    ? null
    : { version: 1, accountId: assigned === CLAUDE_SYSTEM_DEFAULT_ASSIGNMENT ? null : assigned }
}

/** The account a new chat keeps: its workspace's, else its project's, else (when the host keeps
 *  chats on their account) the selected one. Null leaves the chat following the selection. */
export function foundingClaudeAccountPin(
  settings: FoundingSettings,
  location: AgentSessionExecutionLocation
): ClaudeAccountPin | null {
  // Account ids belong to this host's own account folders.
  if (location.executionHostId !== LOCAL_EXECUTION_HOST_ID || location.wslDistro !== null) {
    return null
  }
  const assigned = assignedClaudeAccountPin(settings, location.workspaceId)
  if (assigned) {
    return assigned
  }
  return settings.claudeChatsKeepAccount
    ? {
        version: 1,
        accountId: getSelectedClaudeAccountIdForTarget(settings, { runtime: 'host' })
      }
    : null
}

/** The pin and home a new Claude chat is created with; null keeps today's selection-following chat. */
export function foundingClaudeAccount(
  agent: string,
  settings: FoundingSettings,
  location: AgentSessionExecutionLocation
) {
  const router = getClaudeProfileRouter()
  const accountPin =
    router && agent === 'claude' ? foundingClaudeAccountPin(settings, location) : null
  if (!router || !accountPin) {
    return null
  }
  const { home } = claudePinnedHome(router, accountPin)
  return { accountPin, accountHome: agentSessionAccountHome(CLAUDE_STRUCTURED_AGENT, home) }
}

/** The home a chat's pin runs in, for the host's account checks; null when nothing is pinned here.
 *  Throws for a removed account. */
export function pinnedClaudeSessionHome(accountPin: unknown) {
  const router = getClaudeProfileRouter()
  const pin = parseClaudeAccountPin(accountPin)
  return router && pin
    ? agentSessionAccountHome(CLAUDE_STRUCTURED_AGENT, claudePinnedHome(router, pin).home)
    : null
}

import type { CommitMessageGenerationTarget } from '../../text-generation/source-control-text-generation-types'
import {
  prepareLocalCommitMessageAgentEnv,
  type CommitMessageAgentEnvironmentResolvers
} from '../../text-generation/execution/commit-message-agent-environment'
import { assignedClaudeAccountPin } from '../../runtime/agent-session/environment/claude-account-pin-founding'
import type { ClaudeAccountPin } from '../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'

/** The Claude account naming runs on: the chat whose first message it reads, else the workspace's
 *  or project's assignment. Null leaves it to the selection. */
export function firstWorkClaudePin(
  deps: { getChatClaudePin?: (worktreeId: string) => ClaudeAccountPin | null },
  settings: Parameters<typeof assignedClaudeAccountPin>[0],
  worktreeId: string
): ClaudeAccountPin | null {
  return deps.getChatClaudePin?.(worktreeId) ?? assignedClaudeAccountPin(settings, worktreeId)
}

export async function resolveGenerationTarget(
  worktreePath: string,
  agentId: string,
  deps: { getAgentEnvResolvers: () => CommitMessageAgentEnvironmentResolvers | undefined },
  claudePin: ClaudeAccountPin | null = null
): Promise<CommitMessageGenerationTarget | null> {
  const localEnv = await prepareLocalCommitMessageAgentEnv(
    agentId,
    deps.getAgentEnvResolvers(),
    undefined,
    claudePin
  )
  if (!localEnv.ok) {
    return null
  }
  return { kind: 'local', cwd: worktreePath, ...(localEnv.env ? { env: localEnv.env } : {}) }
}

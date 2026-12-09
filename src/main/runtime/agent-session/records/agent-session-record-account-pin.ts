import type { ClaudeAccountPin } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import type { AgentSessionRecord } from '../../../../shared/agent-session/lifecycle/agent-session-record'

export type AgentSessionAccountPinChange = {
  /** Null releases the chat: it follows the host's selection again. */
  accountPin: ClaudeAccountPin | null
  accountHome: AgentSessionRecord['accountHome']
  now: number
}

/** Pin and home move together: the next launch runs on the home, and the host's check expects it. */
export function pinAgentSessionRecordAccount(
  record: AgentSessionRecord,
  { accountPin, accountHome, now }: AgentSessionAccountPinChange
): AgentSessionRecord {
  if (accountPin === null) {
    const { accountPin: _released, ...unpinned } = record
    return { ...unpinned, accountHome, updatedAt: now }
  }
  return { ...record, accountPin, accountHome, updatedAt: now }
}

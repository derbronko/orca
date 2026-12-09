import type { ClaudeAccountPin } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import type { AgentSessionRecord } from '../../../../shared/agent-session/lifecycle/agent-session-record'

export type AgentSessionAccountPinChange = {
  accountPin: ClaudeAccountPin
  accountHome: AgentSessionRecord['accountHome']
  now: number
}

/** Pin and home move together: the next launch runs on the home, and the host's check expects it. */
export function pinAgentSessionRecordAccount(
  record: AgentSessionRecord,
  { accountPin, accountHome, now }: AgentSessionAccountPinChange
): AgentSessionRecord {
  return { ...record, accountPin, accountHome, updatedAt: now }
}

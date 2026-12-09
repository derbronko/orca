import type { ClaudeAccountPin } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import type { AgentSessionRecord } from '../../../../shared/agent-session/lifecycle/agent-session-record'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'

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
  // The caller checked this before awaiting; a switch to another agent may have landed since.
  if (
    record.provider !== 'claude' ||
    record.location.executionHostId !== LOCAL_EXECUTION_HOST_ID ||
    record.location.wslDistro !== null
  ) {
    return record
  }
  if (accountPin === null) {
    const { accountPin: _released, ...unpinned } = record
    return { ...unpinned, accountHome, updatedAt: now }
  }
  return { ...record, accountPin, accountHome, updatedAt: now }
}

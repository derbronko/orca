import {
  claudeAccountPin,
  type ClaudeAccountPin
} from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import type { AgentSessionRecordStore } from '../records/agent-session-record-store'
import { pinnedClaudeSessionHome } from './claude-account-pin-founding'

type ChatAccountStore = Pick<AgentSessionRecordStore, 'getRecord' | 'updateRecord'>

/** The account one chat is pinned to; null when it follows the host's selection. */
export function claudeChatAccount(
  store: ChatAccountStore,
  sessionId: string
): { accountId: string | null } | null {
  const record = store.getRecord(sessionId)
  const pin = record ? claudeAccountPin(record) : null
  return pin ? { accountId: pin.accountId } : null
}

/** Moves one chat to another account. Pin and home change together; the next message replaces the
 *  chat's agent. Other chats and the host selection stay as they are. */
export async function setClaudeChatAccount(
  store: ChatAccountStore,
  sessionId: string,
  accountId: string | null
): Promise<void> {
  const record = store.getRecord(sessionId)
  if (
    record?.provider !== 'claude' ||
    record.location.executionHostId !== LOCAL_EXECUTION_HOST_ID ||
    record.location.wslDistro !== null
  ) {
    throw new Error('Only a Claude chat on this computer can be given an account')
  }
  const accountPin: ClaudeAccountPin = { version: 1, accountId }
  // Throws for an unknown account, before anything is written.
  const accountHome = pinnedClaudeSessionHome(accountPin)
  if (!accountHome) {
    throw new Error('Claude accounts are not available on this computer')
  }
  await store.updateRecord(sessionId, {
    kind: 'account-pin',
    accountPin,
    accountHome,
    now: Date.now()
  })
}

import {
  claudeAccountPin,
  type ClaudeAccountPin
} from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-pin'
import { realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { requireLegacyAgentSessionAccountHome } from '../../../../shared/agent-session/lifecycle/accounts/agent-session-account-home'
import { agentSessionProviderHandleChainHead } from '../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle'
import type { AgentSessionRecord } from '../../../../shared/agent-session/lifecycle/agent-session-record'
import { getClaudeProfileRouter } from '../../../claude-accounts/profiles/routing/claude-profile-installed-router'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import type { AgentSessionRecordStore } from '../records/agent-session-record-store'
import { pinnedClaudeSessionHome } from './claude-account-pin-founding'

type ChatAccountStore = Pick<AgentSessionRecordStore, 'getRecord' | 'updateRecord'>

async function sharesProjects(
  current: AgentSessionRecord['accountHome'],
  target: AgentSessionRecord['accountHome']
): Promise<boolean> {
  try {
    const [from, to] = await Promise.all(
      [current, target].map((home) =>
        realpath(join(requireLegacyAgentSessionAccountHome(home).path, 'projects'))
      )
    )
    return from === to
  } catch {
    return false
  }
}

/** The account one chat is pinned to; null when it follows the host's selection. */
export function claudeChatAccount(
  store: ChatAccountStore,
  sessionId: string
): { accountId: string | null } | null {
  const record = store.getRecord(sessionId)
  const pin = record ? claudeAccountPin(record) : null
  return pin ? { accountId: pin.accountId } : null
}

function localClaudeChat(store: ChatAccountStore, sessionId: string): AgentSessionRecord {
  const record = store.getRecord(sessionId)
  if (
    record?.provider !== 'claude' ||
    record.location.executionHostId !== LOCAL_EXECUTION_HOST_ID ||
    record.location.wslDistro !== null
  ) {
    throw new Error('Only a Claude chat on this computer can be given an account')
  }
  return record
}

/** Releases one chat: it follows the host's selection again, as chats did before pinning. Its home
 *  stays as it is until the usual follow-the-selection move replaces it. */
export async function followClaudeAccountSelection(
  store: ChatAccountStore,
  sessionId: string
): Promise<void> {
  const record = localClaudeChat(store, sessionId)
  await store.updateRecord(sessionId, {
    kind: 'account-pin',
    accountPin: null,
    accountHome: record.accountHome,
    now: Date.now()
  })
}

/** Moves one chat to another account. Pin and home change together; the next message replaces the
 *  chat's agent. Other chats and the host selection stay as they are. */
export async function setClaudeChatAccount(
  store: ChatAccountStore,
  sessionId: string,
  accountId: string | null
): Promise<void> {
  const record = localClaudeChat(store, sessionId)
  const accountPin: ClaudeAccountPin = { version: 1, accountId }
  // Throws for an unknown account, before anything is written.
  const accountHome = pinnedClaudeSessionHome(accountPin)
  if (!accountHome) {
    throw new Error('Claude accounts are not available on this computer')
  }
  // A chat with history resumes from the folder of its first account; the new one must read the same.
  if (agentSessionProviderHandleChainHead(record.providerHandleChain)) {
    const router = getClaudeProfileRouter()
    if (accountId && router) {
      await router.prepareAccountForLaunch(accountId)
    }
    if (!(await sharesProjects(record.accountHome, accountHome))) {
      throw new Error("This chat's history is not shared with that account, so it cannot move.")
    }
  }
  await store.updateRecord(sessionId, {
    kind: 'account-pin',
    accountPin,
    accountHome,
    now: Date.now()
  })
}

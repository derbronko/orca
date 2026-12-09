import {
  ClaudeChatAccountParams,
  SetClaudeChatAccountParams
} from '../../../../../shared/rpc-contract/accounts/accounts-params'
import {
  claudeChatAccount,
  followClaudeAccountSelection,
  setClaudeChatAccount
} from '../../../agent-session/environment/claude-chat-account-change'
import { defineMethod } from '../../core'

// Choosing which login a chat spends is account administration, so shared guests cannot.
export const CLAUDE_CHAT_ACCOUNT_METHODS = [
  defineMethod({
    name: 'accounts.claudeChatAccount',
    permission: 'accounts-admin',
    share: 'not-shared',
    params: ClaudeChatAccountParams,
    handler: async (params, { runtime }) => ({
      account: claudeChatAccount(await runtime.openAgentSessionRecordStore(), params.sessionId)
    })
  }),
  defineMethod({
    name: 'accounts.setClaudeChatAccount',
    permission: 'accounts-admin',
    share: 'not-shared',
    params: SetClaudeChatAccountParams,
    handler: async (params, { runtime }) => {
      const store = await runtime.openAgentSessionRecordStore()
      await setClaudeChatAccount(store, params.sessionId, params.accountId)
      return { account: claudeChatAccount(store, params.sessionId) }
    }
  }),
  defineMethod({
    name: 'accounts.followClaudeAccountSelection',
    permission: 'accounts-admin',
    share: 'not-shared',
    params: ClaudeChatAccountParams,
    handler: async (params, { runtime }) => {
      const store = await runtime.openAgentSessionRecordStore()
      await followClaudeAccountSelection(store, params.sessionId)
      return { account: claudeChatAccount(store, params.sessionId) }
    }
  })
]

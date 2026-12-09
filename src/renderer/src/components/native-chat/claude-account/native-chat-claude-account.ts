import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import {
  readClaudeChatAccount,
  setClaudeChatAccount,
  type ClaudeChatAccount
} from '@/runtime/provider-accounts/claude-chat/claude-chat-account-client'

/** The chat the composer belongs to; absent outside a structured chat. */
export const NativeChatClaudeAccountContext = createContext<{
  sessionId: string
  target: RuntimeClientTarget
} | null>(null)

/** The account a local Claude chat keeps. `account` is null while unknown or when the chat
 *  follows the host's selection. */
export function useClaudeChatAccount(
  chat: { sessionId: string; target: RuntimeClientTarget } | null,
  agent: string | undefined,
  /** A new value reads the chat's account again, e.g. after a failure that may follow a switch. */
  refreshKey?: unknown
): {
  account: ClaudeChatAccount | null
  change: (accountId: string | null) => Promise<void>
} {
  const [account, setAccount] = useState<ClaudeChatAccount | null>(null)
  const sessionId = chat?.sessionId
  const target = chat?.target
  const applies = agent === 'claude' && target?.kind === 'local' && sessionId !== undefined
  useEffect(() => {
    if (!applies || !target || !sessionId) {
      setAccount(null)
      return
    }
    let current = true
    void readClaudeChatAccount(target, sessionId).then(
      (found) => current && setAccount(found),
      () => current && setAccount(null)
    )
    return () => {
      current = false
    }
  }, [applies, sessionId, target, refreshKey])
  const change = useCallback(
    async (accountId: string | null) => {
      if (applies && target && sessionId) {
        setAccount(await setClaudeChatAccount(target, sessionId, accountId))
      }
    },
    [applies, sessionId, target]
  )
  return { account, change }
}

export function useNativeChatClaudeAccount(agent: string | undefined) {
  return useClaudeChatAccount(useContext(NativeChatClaudeAccountContext), agent)
}

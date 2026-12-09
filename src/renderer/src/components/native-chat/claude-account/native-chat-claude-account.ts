import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import {
  followClaudeAccountSelection,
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
 *  follows the host's selection; `following` is true once the read says it follows. */
export function useClaudeChatAccount(
  chat: { sessionId: string; target: RuntimeClientTarget } | null,
  agent: string | undefined,
  /** A new value reads the chat's account again, e.g. after a failure that may follow a switch. */
  refreshKey?: unknown
): {
  account: ClaudeChatAccount | null
  following: boolean
  change: (accountId: string | null) => Promise<void>
  /** Releases the chat so it follows the host's selection again. */
  follow: () => Promise<void>
} {
  const [read, setRead] = useState<{ account: ClaudeChatAccount | null } | null>(null)
  const sessionId = chat?.sessionId
  const target = chat?.target
  const applies = agent === 'claude' && target?.kind === 'local' && sessionId !== undefined
  useEffect(() => {
    if (!applies || !target || !sessionId) {
      setRead(null)
      return
    }
    let current = true
    void readClaudeChatAccount(target, sessionId).then(
      (found) => current && setRead({ account: found }),
      () => current && setRead(null)
    )
    return () => {
      current = false
    }
  }, [applies, sessionId, target, refreshKey])
  const change = useCallback(
    async (accountId: string | null) => {
      if (applies && target && sessionId) {
        setRead({ account: await setClaudeChatAccount(target, sessionId, accountId) })
      }
    },
    [applies, sessionId, target]
  )
  const follow = useCallback(async () => {
    if (applies && target && sessionId) {
      setRead({ account: await followClaudeAccountSelection(target, sessionId) })
    }
  }, [applies, sessionId, target])
  return {
    account: read?.account ?? null,
    following: read !== null && read.account === null,
    change,
    follow
  }
}

export function useNativeChatClaudeAccount(agent: string | undefined) {
  return useClaudeChatAccount(useContext(NativeChatClaudeAccountContext), agent)
}

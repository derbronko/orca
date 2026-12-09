import { useAppStore } from '@/store'
import { useClaudeChatAccount } from '../claude-account/native-chat-claude-account'
import { activeManagedSignInAccountId } from './native-chat-sign-in-account'

/** The local managed account a chat's sign-in is for: the account the chat keeps, else the selected one. */
export function useNativeChatSignInAccountId(
  input: Parameters<typeof activeManagedSignInAccountId>[1] & {
    sessionId: string
    failure: unknown
  }
): string | null {
  const { account: kept } = useClaudeChatAccount(
    { sessionId: input.sessionId, target: input.target },
    input.agent,
    input.failure
  )
  return useAppStore((s) => activeManagedSignInAccountId(s.settings, input, kept))
}

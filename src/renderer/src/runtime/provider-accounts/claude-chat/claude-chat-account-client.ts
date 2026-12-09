import { callRuntimeRpc } from '../../rpc/calls/runtime-rpc-call'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'

/** The account one chat keeps; `accountId` null is System default. */
export type ClaudeChatAccount = { accountId: string | null }

type Reply = { account: ClaudeChatAccount | null }

/** Null when the chat follows the host's selection. */
export async function readClaudeChatAccount(
  target: RuntimeClientTarget,
  sessionId: string
): Promise<ClaudeChatAccount | null> {
  const reply = await callRuntimeRpc<Reply>(target, 'accounts.claudeChatAccount', { sessionId })
  return reply.account
}

/** Releases this chat: it follows the host's selection again. */
export async function followClaudeAccountSelection(
  target: RuntimeClientTarget,
  sessionId: string
): Promise<ClaudeChatAccount | null> {
  const reply = await callRuntimeRpc<Reply>(target, 'accounts.followClaudeAccountSelection', {
    sessionId
  })
  return reply.account
}

/** Moves this chat only; the host's selection and other chats stay as they are. */
export async function setClaudeChatAccount(
  target: RuntimeClientTarget,
  sessionId: string,
  accountId: string | null
): Promise<ClaudeChatAccount | null> {
  const reply = await callRuntimeRpc<Reply>(target, 'accounts.setClaudeChatAccount', {
    sessionId,
    accountId
  })
  return reply.account
}

import { z } from 'zod'
import { lazyZodSchema } from '../../../schema/lazy-zod-schema'
import type { AgentSessionRecord } from '../agent-session-record'

const claudeAccountPinSchema = lazyZodSchema(() =>
  z
    .object({
      version: z.literal(1),
      /** Null pins System default. */
      accountId: z
        .string()
        .max(512)
        .regex(/^[a-zA-Z0-9_-]+$/)
        .nullable()
    })
    .strict()
)

export type ClaudeAccountPin = z.infer<typeof claudeAccountPinSchema>

/** The account this chat keeps. Null means it follows the host selection; a malformed value reads
 *  the same way, so a bad field never makes the chat unreadable. */
export function claudeAccountPin(
  record: Pick<AgentSessionRecord, 'provider' | 'accountPin'>
): ClaudeAccountPin | null {
  if (record.provider !== 'claude') {
    return null
  }
  const parsed = claudeAccountPinSchema.safeParse(record.accountPin)
  return parsed.success ? parsed.data : null
}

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
  return record.provider === 'claude' ? parseClaudeAccountPin(record.accountPin) : null
}

/** The stored pin whatever agent the chat runs now: switching back to Claude returns to it. */
export function parseClaudeAccountPin(value: unknown): ClaudeAccountPin | null {
  const parsed = claudeAccountPinSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

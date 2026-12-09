export type ClaudeChatAccountSettings = {
  /** New Claude chats keep the account they started on, whatever is selected later. */
  claudeChatsKeepAccount?: boolean
  /** Account new Claude chats of a workspace or project keep. */
  claudeAccountAssignments?: Record<string, string>
  /** Colours the user chose per saved account id; the rest show an automatic colour. */
  claudeAccountColors?: Record<string, string>
}

/** Keys and values of `GlobalSettings.claudeAccountAssignments`. */
export const CLAUDE_SYSTEM_DEFAULT_ASSIGNMENT = 'system'

export function claudeAssignmentWorkspaceKey(workspaceId: string): string {
  return `workspace:${workspaceId}`
}

export function claudeAssignmentProjectKey(repoId: string): string {
  return `project:${repoId}`
}

/** The assignments left once `accountId` is gone, or null when none pointed at it. A removed
 *  account would otherwise make every new chat in its workspaces and projects fail to start. */
export function withoutClaudeAssignmentsTo(
  assignments: Record<string, string> | undefined,
  accountId: string
): Record<string, string> | null {
  const kept = Object.entries(assignments ?? {}).filter(([, assigned]) => assigned !== accountId)
  return kept.length === Object.keys(assignments ?? {}).length ? null : Object.fromEntries(kept)
}

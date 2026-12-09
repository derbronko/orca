export type ClaudeChatAccountSettings = {
  /** New Claude chats keep the account they started on, whatever is selected later. */
  claudeChatsKeepAccount?: boolean
  /** Account new Claude chats of a workspace or project keep. */
  claudeAccountAssignments?: Record<string, string>
}

/** Keys and values of `GlobalSettings.claudeAccountAssignments`. */
export const CLAUDE_SYSTEM_DEFAULT_ASSIGNMENT = 'system'

export function claudeAssignmentWorkspaceKey(workspaceId: string): string {
  return `workspace:${workspaceId}`
}

export function claudeAssignmentProjectKey(repoId: string): string {
  return `project:${repoId}`
}

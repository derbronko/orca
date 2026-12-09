import { useCallback } from 'react'
import { useAppStore } from '@/store'
import {
  CLAUDE_SYSTEM_DEFAULT_ASSIGNMENT,
  claudeAssignmentProjectKey,
  claudeAssignmentWorkspaceKey
} from '../../../../../../shared/agent-accounts/claude/claude-account-assignment'

export const CLAUDE_INHERIT = '__inherit__'
const SYSTEM_CHOICE = '__system_default__'

/** The workspace's or project's assigned account as a menu value: `__inherit__` when none. */
export function useClaudeAccountAssignment(
  scope: { kind: 'workspace'; id: string } | { kind: 'project'; id: string }
): { value: string; assign: (choice: string) => Promise<void> } {
  const key =
    scope.kind === 'workspace'
      ? claudeAssignmentWorkspaceKey(scope.id)
      : claudeAssignmentProjectKey(scope.id)
  const stored = useAppStore((state) => state.settings?.claudeAccountAssignments?.[key])
  const updateSettings = useAppStore((state) => state.updateSettings)
  const assign = useCallback(
    async (choice: string) => {
      // Read now, so two quick picks on different rows do not overwrite each other.
      const current = { ...useAppStore.getState().settings?.claudeAccountAssignments }
      if (choice === CLAUDE_INHERIT) {
        delete current[key]
      } else {
        current[key] = choice === SYSTEM_CHOICE ? CLAUDE_SYSTEM_DEFAULT_ASSIGNMENT : choice
      }
      await updateSettings({ claudeAccountAssignments: current })
    },
    [key, updateSettings]
  )
  const value =
    stored === undefined
      ? CLAUDE_INHERIT
      : stored === CLAUDE_SYSTEM_DEFAULT_ASSIGNMENT
        ? SYSTEM_CHOICE
        : stored
  return { value, assign }
}

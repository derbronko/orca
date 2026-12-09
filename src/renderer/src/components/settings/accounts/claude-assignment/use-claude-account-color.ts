import { useAppStore } from '@/store'
import { claudeAccountColor } from '../../../../../../shared/agent-accounts/claude/claude-account-color'

/** The colour of one account, or of System default for null. */
export function useClaudeAccountColor(accountId: string | null): string {
  const colors = useAppStore((state) => state.settings?.claudeAccountColors)
  return claudeAccountColor(colors, accountId)
}

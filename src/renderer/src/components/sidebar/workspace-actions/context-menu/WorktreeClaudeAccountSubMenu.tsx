import { KeyRound } from 'lucide-react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { ClaudeAccountDot } from '@/components/settings/accounts/claude-assignment/ClaudeAccountDot'
import { claudeAccountChoices } from '@/components/settings/accounts/claude-assignment/claude-account-choices'
import { useClaudeSystemDefaultEmail } from '@/components/settings/accounts/claude-assignment/use-claude-system-default-email'
import {
  CLAUDE_INHERIT,
  useClaudeAccountAssignment
} from '@/components/settings/accounts/claude-assignment/use-claude-account-assignment'

/** The account new Claude chats in this workspace start on; empty falls back to the project's. */
export function WorktreeClaudeAccountSubMenu({
  workspaceId,
  disabled
}: {
  workspaceId: string
  disabled: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const settings = useAppStore((state) => state.settings)
  const { value, assign } = useClaudeAccountAssignment({ kind: 'workspace', id: workspaceId })
  const systemDefaultEmail = useClaudeSystemDefaultEmail()
  if (!settings || settings.claudeManagedAccounts.length === 0) {
    return null
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={disabled}>
        <KeyRound className="size-3.5" />
        {t('sidebar.workspace.claudeAccount.submenu', 'Claude account')}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => void assign(next)}>
          <DropdownMenuRadioItem value={CLAUDE_INHERIT}>
            {t('sidebar.workspace.claudeAccount.inherit', 'Follow the project')}
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          {claudeAccountChoices(settings, t, systemDefaultEmail).map((choice) => (
            <DropdownMenuRadioItem key={choice.value} value={choice.value}>
              <span className="flex min-w-0 items-center gap-2">
                <ClaudeAccountDot color={choice.color} />
                {choice.label}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

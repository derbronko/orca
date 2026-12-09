import { ChevronDown, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { errorMessage } from '../../../../../shared/errors/error-message'
import { claudeAccountChoices } from '@/components/settings/accounts/claude-assignment/claude-account-choices'
import { useNativeChatClaudeAccount } from './native-chat-claude-account'

const SYSTEM_DEFAULT = '__system_default__'
const FOLLOW_SELECTION = '__follow_selection__'

/** Which account this chat keeps, and a way to move this chat alone. A chat that keeps no account
 *  shows the status bar's selection it follows; picking an account makes it keep that one. */
export function NativeChatClaudeAccountChip({
  agent
}: {
  agent: string | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  const { account, following, change, follow } = useNativeChatClaudeAccount(agent)
  const settings = useAppStore((state) => state.settings)
  if (!account && !following) {
    return null
  }
  const choices = claudeAccountChoices(settings, t)
  const value = account ? (account.accountId ?? SYSTEM_DEFAULT) : FOLLOW_SELECTION
  const shownValue = account ? value : (settings?.activeClaudeManagedAccountId ?? SYSTEM_DEFAULT)
  // A removed account is not in the list: say so instead of showing another one.
  const shown =
    choices.find((choice) => choice.value === shownValue)?.label ??
    t('components.native-chat.claudeAccount.removed', 'Removed account')
  const pick = (next: string): Promise<void> =>
    next === FOLLOW_SELECTION ? follow() : change(next === SYSTEM_DEFAULT ? null : next)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          data-claude-chat-account=""
          className="h-5.5 min-w-0 max-w-44 shrink justify-start"
          aria-label={t(
            'components.native-chat.claudeAccount.chipLabel',
            'This chat uses {{account}}. Change',
            { account: shown }
          )}
        >
          <KeyRound className="size-3" aria-hidden />
          <span className="min-w-0 truncate text-2xs">
            {account
              ? shown
              : t('components.native-chat.claudeAccount.following', 'Selection: {{account}}', {
                  account: shown
                })}
          </span>
          <ChevronDown className="size-3 shrink-0" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-72">
        <DropdownMenuLabel>
          {t('components.native-chat.claudeAccount.menuTitle', 'This chat uses')}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) =>
            void pick(next).catch((error: unknown) => toast.error(errorMessage(error)))
          }
        >
          <DropdownMenuRadioItem value={FOLLOW_SELECTION}>
            {t('components.native-chat.claudeAccount.follow', 'Follow the selected account')}
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          {choices.map((choice) => (
            <DropdownMenuRadioItem key={choice.value} value={choice.value}>
              {choice.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <p className="px-2 py-1.5 text-xs text-muted-foreground">
          {t(
            'components.native-chat.claudeAccount.menuHint',
            'Only this chat changes. Its next message starts on the new account.'
          )}
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

import { KeyRound } from 'lucide-react'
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
import { useClaudeSystemDefaultEmail } from '@/components/settings/accounts/claude-assignment/use-claude-system-default-email'
import { useNativeChatClaudeAccount } from './native-chat-claude-account'

const SYSTEM_DEFAULT = '__system_default__'
const FOLLOW_SELECTION = '__follow_selection__'

/** Which account this chat keeps, and a way to move this chat alone. A chat that keeps no account
 *  follows the global account; picking one here makes it keep that one. */
export function NativeChatClaudeAccountChip({
  agent
}: {
  agent: string | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  const { account, following, change, follow } = useNativeChatClaudeAccount(agent)
  const settings = useAppStore((state) => state.settings)
  const systemDefaultEmail = useClaudeSystemDefaultEmail()
  if (!account && !following) {
    return null
  }
  const choices = claudeAccountChoices(settings, t, systemDefaultEmail)
  const value = account ? (account.accountId ?? SYSTEM_DEFAULT) : FOLLOW_SELECTION
  const globalValue = settings?.activeClaudeManagedAccountId ?? SYSTEM_DEFAULT
  // A removed account is not in the list: say so instead of showing another one.
  const labelOf = (id: string): string =>
    choices.find((choice) => choice.value === id)?.label ??
    t('components.native-chat.claudeAccount.removed', 'Removed account')
  const globalLabel =
    globalValue === SYSTEM_DEFAULT && systemDefaultEmail ? systemDefaultEmail : labelOf(globalValue)
  const shown = account ? labelOf(value) : globalLabel
  const pick = (next: string): Promise<void> =>
    next === FOLLOW_SELECTION ? follow() : change(next === SYSTEM_DEFAULT ? null : next)
  // Icon only: neutral while the chat follows the global account, coloured once it keeps its own.
  const label = account
    ? t('components.native-chat.claudeAccount.chipLabel', 'This chat uses {{account}}. Change', {
        account: shown
      })
    : t(
        'components.native-chat.claudeAccount.chipFollowing',
        'This chat follows the Orca default ({{account}}). Change',
        { account: shown }
      )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          data-claude-chat-account=""
          className="h-5.5 shrink-0"
          aria-label={label}
          title={label}
        >
          <KeyRound className={account ? 'size-3 text-primary' : 'size-3'} aria-hidden />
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
            {t('components.native-chat.claudeAccount.follow', 'Orca default: {{account}}', {
              account: globalLabel
            })}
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

import { claudeAccountColor } from '../../../../../../shared/agent-accounts/claude/claude-account-color'
import { getManagedAccountDisplayName } from '../../../../../../shared/agent-accounts/managed-account-display-names'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import type { Translate } from '@/i18n/use-translate'

export const CLAUDE_SYSTEM_DEFAULT_CHOICE = '__system_default__'

export type ClaudeAccountChoice = { value: string; label: string; color: string }

/** Accounts a chat can keep on this computer: System default first, then each saved account.
 *  The System default value is `__system_default__`; every other value is an account id. */
export function claudeAccountChoices(
  settings: Pick<
    GlobalSettings,
    'claudeManagedAccounts' | 'managedAccountDisplayNames' | 'claudeAccountColors'
  > | null,
  t: Translate,
  /** The login System default is signed in with, as in Settings → Accounts. */
  systemDefaultEmail: string | null = null
): ClaudeAccountChoice[] {
  const colors = settings?.claudeAccountColors
  return [
    {
      value: CLAUDE_SYSTEM_DEFAULT_CHOICE,
      label: systemDefaultEmail
        ? t('accounts.claude.systemDefaultNamed', 'System default: {{value0}}', {
            value0: systemDefaultEmail
          })
        : t('accounts.claude.systemDefault', 'System default'),
      color: claudeAccountColor(colors, null)
    },
    ...(settings?.claudeManagedAccounts ?? [])
      .filter((account) => account.managedAuthRuntime !== 'wsl')
      .map((account) => {
        const name = getManagedAccountDisplayName(
          settings?.managedAccountDisplayNames,
          'claude',
          account.id
        )
        return {
          value: account.id,
          label: name && name !== account.email ? `${name} (${account.email})` : account.email,
          color: claudeAccountColor(colors, account.id)
        }
      })
  ]
}

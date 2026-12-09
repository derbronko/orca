import { getManagedAccountDisplayName } from '../../../../../../shared/agent-accounts/managed-account-display-names'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import type { Translate } from '@/i18n/use-translate'

/** Accounts a chat can keep on this computer: System default first, then each saved account.
 *  The System default value is `__system_default__`; every other value is an account id. */
export function claudeAccountChoices(
  settings: Pick<GlobalSettings, 'claudeManagedAccounts' | 'managedAccountDisplayNames'> | null,
  t: Translate,
  /** The login System default is signed in with, as in Settings → Accounts. */
  systemDefaultEmail: string | null = null
): { value: string; label: string }[] {
  return [
    {
      value: '__system_default__',
      label: systemDefaultEmail
        ? t('accounts.claude.systemDefaultNamed', 'System default: {{value0}}', {
            value0: systemDefaultEmail
          })
        : t('accounts.claude.systemDefault', 'System default')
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
          label: name && name !== account.email ? `${name} (${account.email})` : account.email
        }
      })
  ]
}

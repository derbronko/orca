import { useTransition } from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { errorMessage } from '../../../../../../shared/errors/error-message'
import { SettingsSwitchRow } from '../../form-controls/SettingsFormControls'
import { SearchableSetting } from '../../section-layout/SearchableSetting'
import { SettingsGroup } from '../../section-layout/SettingsGroup'

/** Whether a new Claude chat keeps the account that was selected when it started. */
export function ClaudeChatsKeepAccountSetting(): React.JSX.Element {
  const t = useTranslate()
  const keep = useAppStore((state) => state.settings?.claudeChatsKeepAccount === true)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const [saving, startTransition] = useTransition()
  const label = t('accounts.claude.keepChatAccount.title', 'Chats keep their account')
  const description = t(
    'accounts.claude.keepChatAccount.description',
    'A new Claude chat stays on the account it started on, even when you select another one later. A workspace or project can pick its own account.'
  )
  return (
    <div id="accounts-claude-keep-account" className="scroll-mt-6">
      <SettingsGroup>
        <SearchableSetting title={label} description={description} forceVisible>
          <SettingsSwitchRow
            label={label}
            description={description}
            ariaLabel={label}
            checked={keep}
            disabled={saving}
            onChange={() =>
              startTransition(async () => {
                try {
                  await updateSettings({ claudeChatsKeepAccount: !keep })
                } catch (error) {
                  toast.error(errorMessage(error))
                }
              })
            }
          />
        </SearchableSetting>
      </SettingsGroup>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../../ui/button'
import { errorMessage } from '../../../../../../shared/errors/error-message'
import {
  CLAUDE_SYSTEM_DEFAULT_COLOR_KEY,
  withClaudeAccountColor
} from '../../../../../../shared/agent-accounts/claude/claude-account-color'
import { SearchableSetting } from '../../section-layout/SearchableSetting'
import { SettingsGroup } from '../../section-layout/SettingsGroup'
import { CLAUDE_SYSTEM_DEFAULT_CHOICE, claudeAccountChoices } from './claude-account-choices'
import { useClaudeSystemDefaultEmail } from './use-claude-system-default-email'

function ColorInput({
  value,
  label,
  onCommit
}: {
  value: string
  label: string
  onCommit: (color: string) => void
}): React.JSX.Element {
  const input = useRef<HTMLInputElement>(null)
  // The native `change` event fires once the picker closes; React's onChange fires on every drag step.
  useEffect(() => {
    const element = input.current
    if (!element) {
      return
    }
    const commit = (): void => onCommit(element.value)
    element.addEventListener('change', commit)
    return () => element.removeEventListener('change', commit)
  }, [onCommit])
  return (
    <input
      ref={input}
      type="color"
      defaultValue={value}
      key={value}
      aria-label={label}
      className="size-6 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
    />
  )
}

/** One colour per Claude account, shown wherever the account is picked. Automatic until set. */
export function ClaudeAccountColorsSetting(): React.JSX.Element | null {
  const t = useTranslate()
  const settings = useAppStore((state) => state.settings)
  const updateSettings = useAppStore((state) => state.updateSettings)
  const systemDefaultEmail = useClaudeSystemDefaultEmail()
  if (!settings || settings.claudeManagedAccounts.length === 0) {
    return null
  }
  const keyOf = (value: string): string =>
    value === CLAUDE_SYSTEM_DEFAULT_CHOICE ? CLAUDE_SYSTEM_DEFAULT_COLOR_KEY : value
  const save = async (value: string, color: string | null): Promise<void> => {
    try {
      const current = useAppStore.getState().settings?.claudeAccountColors
      await updateSettings({
        claudeAccountColors: withClaudeAccountColor(current, keyOf(value), color)
      })
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  const title = t('accounts.claude.colors.title', 'Account colours')
  const description = t(
    'accounts.claude.colors.description',
    'Each account gets a colour that shows in the chat key and in the account lists. Pick your own, for example to match a brand.'
  )
  return (
    <div id="accounts-claude-colors" className="scroll-mt-6">
      <SettingsGroup>
        <SearchableSetting title={title} description={description} forceVisible>
          <div className="min-w-0 space-y-1">
            <div className="text-sm font-semibold">{title}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <ul className="mt-3 space-y-2">
            {claudeAccountChoices(settings, t, systemDefaultEmail).map((choice) => (
              <li key={choice.value} className="flex items-center gap-3">
                <ColorInput
                  value={choice.color}
                  label={t('accounts.claude.colors.pick', 'Colour for {{account}}', {
                    account: choice.label
                  })}
                  onCommit={(color) => void save(choice.value, color)}
                />
                <span className="min-w-0 flex-1 truncate text-sm">{choice.label}</span>
                {settings.claudeAccountColors?.[keyOf(choice.value)] ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => void save(choice.value, null)}
                  >
                    {t('accounts.claude.colors.automatic', 'Automatic')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </SearchableSetting>
      </SettingsGroup>
    </div>
  )
}

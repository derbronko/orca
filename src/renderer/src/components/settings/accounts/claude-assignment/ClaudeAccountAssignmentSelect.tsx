import { useId, useState } from 'react'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from '../../../ui/select'
import { SearchableSetting } from '../../section-layout/SearchableSetting'
import { ClaudeAccountDot } from './ClaudeAccountDot'
import { claudeAccountChoices } from './claude-account-choices'
import { useClaudeSystemDefaultEmail } from './use-claude-system-default-email'
import { CLAUDE_INHERIT, useClaudeAccountAssignment } from './use-claude-account-assignment'

/** Which Claude account new chats in this project start on. Existing chats keep theirs. */
export function ClaudeAccountAssignmentSelect({
  projectId,
  forceVisible = false
}: {
  projectId: string
  forceVisible?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const labelId = useId()
  const settings = useAppStore((state) => state.settings)
  const { value, assign } = useClaudeAccountAssignment({ kind: 'project', id: projectId })
  const [failed, setFailed] = useState(false)
  const systemDefaultEmail = useClaudeSystemDefaultEmail()
  if (!settings || settings.claudeManagedAccounts.length === 0) {
    return null
  }
  const title = t('settings.project.claudeAccount.title', 'Claude account')
  const description = t(
    'settings.project.claudeAccount.description',
    'New Claude chats in this project start on this account and keep it. A workspace can pick its own.'
  )
  return (
    <SearchableSetting
      title={title}
      description={description}
      keywords={['claude', 'account', 'login']}
      className="space-y-3 py-3"
      forceVisible={forceVisible}
    >
      <div className="min-w-0 space-y-1">
        <div id={labelId} className="text-sm font-semibold">
          {title}
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Select
        value={value}
        onValueChange={(next) => {
          setFailed(false)
          void assign(next).catch(() => setFailed(true))
        }}
      >
        <SelectTrigger size="sm" className="w-full" aria-labelledby={labelId}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={CLAUDE_INHERIT}>
            {t('settings.project.claudeAccount.inherit', 'Follow the selected account')}
          </SelectItem>
          <SelectSeparator />
          {claudeAccountChoices(settings, t, systemDefaultEmail).map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              <span className="flex min-w-0 items-center gap-2">
                <ClaudeAccountDot color={choice.color} />
                {choice.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {failed ? (
        <p className="text-xs text-destructive" role="alert">
          {t('settings.project.claudeAccount.saveFailed', 'Could not save the account')}
        </p>
      ) : null}
    </SearchableSetting>
  )
}

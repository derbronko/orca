import { describe, expect, it } from 'vitest'
import { firstWorkClaudePin } from './first-work-generation-target'

describe('the Claude account first-work naming runs on', () => {
  const settings = { claudeAccountAssignments: { 'project:repo-1': 'assigned' } }
  const workspace = 'repo-1::/work/tree'

  it('prefers the account of the chat whose first message is read', () => {
    const chat = { version: 1 as const, accountId: 'chat-account' }

    expect(firstWorkClaudePin({ getChatClaudePin: () => chat }, settings, workspace)).toBe(chat)
  })

  it('falls back to the workspace or project assignment', () => {
    expect(firstWorkClaudePin({}, settings, workspace)).toEqual({
      version: 1,
      accountId: 'assigned'
    })
  })

  it('leaves it to the selection when neither names an account', () => {
    expect(firstWorkClaudePin({ getChatClaudePin: () => null }, {}, workspace)).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { foundingClaudeAccountPin } from './claude-account-pin-founding'

const worktree = {
  executionHostId: 'local' as const,
  wslDistro: null,
  workspaceId: 'repo-1::C:/work/feature',
  workspaceKind: 'git-worktree' as const
}

const settings = {
  claudeManagedAccounts: [],
  activeClaudeManagedAccountId: 'selected',
  claudeChatsKeepAccount: true,
  claudeAccountAssignments: {
    'workspace:repo-1::C:/work/feature': 'workspace-account',
    'project:repo-1': 'project-account'
  }
}

describe('foundingClaudeAccountPin', () => {
  it('prefers the workspace over the project', () => {
    expect(foundingClaudeAccountPin(settings, worktree)).toEqual({
      version: 1,
      accountId: 'workspace-account'
    })
    expect(
      foundingClaudeAccountPin(settings, { ...worktree, workspaceId: 'repo-1::C:/work/other' })
    ).toEqual({ version: 1, accountId: 'project-account' })
  })

  it('maps an assignment of System default to a null account', () => {
    expect(
      foundingClaudeAccountPin(
        { ...settings, claudeAccountAssignments: { 'project:repo-1': 'system' } },
        worktree
      )
    ).toEqual({ version: 1, accountId: null })
  })

  it('keeps the current selection only when the host keeps chats on their account', () => {
    const unassigned = { ...settings, claudeAccountAssignments: {} }
    expect(foundingClaudeAccountPin(unassigned, worktree)).toEqual({
      version: 1,
      accountId: 'selected'
    })
    expect(
      foundingClaudeAccountPin({ ...unassigned, claudeChatsKeepAccount: false }, worktree)
    ).toBeNull()
  })

  it('has no project for a folder workspace', () => {
    expect(
      foundingClaudeAccountPin(
        {
          ...settings,
          claudeChatsKeepAccount: false,
          claudeAccountAssignments: { 'project:folder:1': 'project-account' }
        },
        { ...worktree, workspaceId: 'folder:1', workspaceKind: 'folder' }
      )
    ).toBeNull()
  })

  it('never pins a chat on WSL or another host, whose accounts this host does not hold', () => {
    expect(foundingClaudeAccountPin(settings, { ...worktree, wslDistro: 'Ubuntu' })).toBeNull()
    expect(
      foundingClaudeAccountPin(settings, { ...worktree, executionHostId: 'ssh:box' })
    ).toBeNull()
  })
})

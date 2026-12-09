import { describe, expect, it } from 'vitest'
import { withoutClaudeAssignmentsTo } from './claude-account-assignment'

describe('assignments to a removed account', () => {
  it('drops only the entries that name it, System default included in what stays', () => {
    expect(
      withoutClaudeAssignmentsTo(
        { 'workspace:a': 'gone', 'project:b': 'kept', 'project:c': 'system' },
        'gone'
      )
    ).toEqual({ 'project:b': 'kept', 'project:c': 'system' })
  })

  it('says nothing changed when no entry names it', () => {
    expect(withoutClaudeAssignmentsTo({ 'project:b': 'kept' }, 'gone')).toBeNull()
    expect(withoutClaudeAssignmentsTo(undefined, 'gone')).toBeNull()
  })
})

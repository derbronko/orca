import { describe, expect, it } from 'vitest'
import {
  CLAUDE_ACCOUNT_PALETTE,
  CLAUDE_SYSTEM_DEFAULT_COLOR_KEY,
  claudeAccountColor,
  withClaudeAccountColor
} from './claude-account-color'

describe('Claude account colours', () => {
  it('gives an account the same automatic colour every time', () => {
    const first = claudeAccountColor(undefined, 'b45a0ce9-589b-4f77-b252-c9bf3657b4ac')
    expect(claudeAccountColor({}, 'b45a0ce9-589b-4f77-b252-c9bf3657b4ac')).toBe(first)
    expect(CLAUDE_ACCOUNT_PALETTE).toContain(first)
  })

  it('colours System default too', () => {
    expect(CLAUDE_ACCOUNT_PALETTE).toContain(claudeAccountColor(undefined, null))
  })

  it('lets the user colour System default under its own key', () => {
    expect(claudeAccountColor({ [CLAUDE_SYSTEM_DEFAULT_COLOR_KEY]: '#abcdef' }, null)).toBe(
      '#abcdef'
    )
  })

  it('prefers the colour the user chose', () => {
    expect(claudeAccountColor({ work: '#112233' }, 'work')).toBe('#112233')
  })

  it('ignores a stored value that is not a hex colour', () => {
    expect(CLAUDE_ACCOUNT_PALETTE).toContain(claudeAccountColor({ work: 'red; x' }, 'work'))
  })

  it('stores a chosen colour in lower case and clears it with null', () => {
    const set = withClaudeAccountColor({ other: '#000000' }, 'work', '#AABBCC')
    expect(set).toEqual({ other: '#000000', work: '#aabbcc' })
    expect(withClaudeAccountColor(set, 'work', null)).toEqual({ other: '#000000' })
  })

  it('refuses a colour that is not a six-digit hex value', () => {
    expect(() => withClaudeAccountColor({}, 'work', 'blue')).toThrow()
  })
})

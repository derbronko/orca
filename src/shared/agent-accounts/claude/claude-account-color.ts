/** Colours an account gets when the user has not chosen one; every account maps to one for good. */
export const CLAUDE_ACCOUNT_PALETTE = [
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#dc2626',
  '#9333ea',
  '#0891b2',
  '#db2777',
  '#65a30d'
] as const

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

/** The key System default is coloured by; it has no account id. */
export const CLAUDE_SYSTEM_DEFAULT_COLOR_KEY = 'system-default'

function paletteIndex(key: string): number {
  // FNV-1a: small, stable across runs, spreads similar ids apart.
  let hash = 0x811c9dc5
  for (let index = 0; index < key.length; index += 1) {
    hash = Math.imul(hash ^ key.charCodeAt(index), 0x01000193) >>> 0
  }
  return hash % CLAUDE_ACCOUNT_PALETTE.length
}

/** The colour shown for an account: the user's own when set, else a fixed one from the palette.
 *  `accountId` null is System default. */
export function claudeAccountColor(
  colors: Readonly<Record<string, string>> | null | undefined,
  accountId: string | null
): string {
  const key = accountId ?? CLAUDE_SYSTEM_DEFAULT_COLOR_KEY
  const chosen = colors?.[key]
  if (typeof chosen === 'string' && HEX_COLOR.test(chosen)) {
    return chosen.toLowerCase()
  }
  return CLAUDE_ACCOUNT_PALETTE[paletteIndex(key)]
}

/** The next colours map; null clears the user's choice so the account shows its automatic colour. */
export function withClaudeAccountColor(
  colors: Readonly<Record<string, string>> | null | undefined,
  accountId: string,
  color: string | null
): Record<string, string> {
  const next = { ...colors }
  if (color === null) {
    delete next[accountId]
    return next
  }
  if (!HEX_COLOR.test(color)) {
    throw new Error('A colour is six hex digits, like #2563eb.')
  }
  next[accountId] = color.toLowerCase()
  return next
}

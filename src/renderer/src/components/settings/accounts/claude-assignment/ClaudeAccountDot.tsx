/** The account's colour as a small dot, for lists of accounts. */
export function ClaudeAccountDot({ color }: { color: string }): React.JSX.Element {
  return (
    <span
      aria-hidden
      className="inline-block size-2 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
    />
  )
}

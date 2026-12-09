import { useEffect, useState } from 'react'

/** The login the Windows user's own Claude is signed in with, shown next to "System default".
 *  Null until read, or when none is signed in. */
export function useClaudeSystemDefaultEmail(): string | null {
  const [email, setEmail] = useState<string | null>(null)
  useEffect(() => {
    let current = true
    void window.api.claudeAccounts.list().then(
      (state) => current && setEmail(state.systemDefaultEmail ?? null),
      () => undefined
    )
    return () => {
      current = false
    }
  }, [])
  return email
}

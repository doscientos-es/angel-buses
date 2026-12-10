import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { accounts, type DemoAccount } from '../domain/accounts'
import { localSession } from '../infrastructure/session-storage'
type Auth = { account: DemoAccount | null | undefined; select: (id: string | null) => void }
const AuthContext = createContext<Auth | null>(null)
function find(id: string | null) {
  return accounts.find((item) => item.id === id) ?? null
}
export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<DemoAccount | null>()
  useEffect(() => {
    try {
      setAccount(find(localSession.read()))
    } catch {
      setAccount(null)
    }
  }, [])
  function select(id: string | null) {
    const next = find(id)
    setAccount(next)
    try {
      localSession.save(next?.id ?? null)
    } catch {
      /* La sesión puede continuar sin persistencia. */
    }
  }
  return <AuthContext.Provider value={{ account, select }}>{children}</AuthContext.Provider>
}
export function useDemoAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('No se encontró la sesión.')
  return ctx
}

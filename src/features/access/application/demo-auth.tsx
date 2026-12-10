import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import { accounts, driverAccount, driverIdOfAccount, type DemoAccount } from '../domain/accounts'
import { localSession } from '../infrastructure/session-storage'
type Auth = { account: DemoAccount | null | undefined; select: (id: string | null) => void }
const AuthContext = createContext<Auth | null>(null)
export type DriverLookup = (driverId: string) => { id: string; name: string } | undefined
export function DemoAuthProvider({
  children,
  findDriver,
}: {
  children: ReactNode
  /** Los conductores se gestionan en Recursos; la sesión los busca ahí. */
  findDriver: DriverLookup
}) {
  const [account, setAccount] = useState<DemoAccount | null>()
  function find(id: string | null): DemoAccount | null {
    const fixed = accounts.find((item) => item.id === id)
    if (fixed || !id) return fixed ?? null
    const driver = findDriver(driverIdOfAccount(id) ?? '')
    return driver ? driverAccount(driver) : null
  }
  useEffect(() => {
    try {
      setAccount(find(localSession.read()))
    } catch {
      setAccount(null)
    }
    // Solo al abrir: la sesión se restaura una vez.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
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

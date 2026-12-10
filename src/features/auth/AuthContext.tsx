import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import type { Admin } from '@/data/types'
import { adminRepo } from '@/data/repositories/mock'

interface AuthState {
  admin: Admin | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

const MOCK_CREDENTIALS: Record<string, { adminId: string; password: string }> = {
  'tariq@heavymach.pk': { adminId: 'admin-1', password: 'admin123' },
  'bilal@heavymach.pk': { adminId: 'admin-2', password: 'admin123' },
  'sana@heavymach.pk': { adminId: 'admin-3', password: 'admin123' },
}

const SESSION_KEY = 'hm_session'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem(SESSION_KEY)
    if (saved) {
      adminRepo
        .get(saved)
        .then(a => {
          if (a?.isActive) setAdmin(a)
          setIsLoading(false)
        })
        .catch(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [])

  async function login(email: string, password: string) {
    const creds = MOCK_CREDENTIALS[email.toLowerCase().trim()]
    if (!creds || creds.password !== password) {
      throw new Error('INVALID_CREDENTIALS')
    }
    const a = await adminRepo.get(creds.adminId)
    if (!a) throw new Error('INVALID_CREDENTIALS')
    if (!a.isActive) throw new Error('DEACTIVATED')
    localStorage.setItem(SESSION_KEY, a.id)
    setAdmin(a)
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setAdmin(null)
  }

  return (
    <AuthContext.Provider value={{ admin, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

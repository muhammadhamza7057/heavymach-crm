import { Navigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthContext'
import { LoginPage } from '@/features/auth/LoginPage'
import { ProtectedAppShellContent } from '@/app/ProtectedAppShellContent'

function PageSpinner() {
  return (
    <div className="flex h-[100dvh] items-center justify-center bg-[var(--bg)]">
      <div className="h-10 w-10 rounded-full border-3 border-[var(--brand)] border-t-transparent animate-spin" />
    </div>
  )
}

export function AuthenticatedRoutes({ mode }: { mode: 'login' | 'app' }) {
  const { admin, isLoading } = useAuth()
  if (isLoading) return <PageSpinner />

  if (mode === 'login') {
    if (admin) return <Navigate to="/app/dashboard" replace />
    return <LoginPage />
  }

  if (!admin) return <Navigate to="/login" replace />
  return <ProtectedAppShellContent />
}

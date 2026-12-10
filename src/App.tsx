import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { applyTheme, getStoredTheme } from '@/design/theme'
import { LandingPage } from '@/features/landing/LandingPage'

const CrmProviders = lazy(() =>
  import('@/app/CrmProviders').then(m => ({ default: m.CrmProviders }))
)
const DesignPage = lazy(() =>
  import('@/features/design/DesignPage').then(m => ({ default: m.DesignPage }))
)
const AuthenticatedRoutes = lazy(() =>
  import('@/app/AuthenticatedRoutes').then(m => ({ default: m.AuthenticatedRoutes }))
)

function PageSpinner() {
  return (
    <div className="flex h-[100dvh] items-center justify-center bg-[var(--bg)]">
      <div className="h-10 w-10 rounded-full border-3 border-[var(--brand)] border-t-transparent animate-spin" />
    </div>
  )
}

function LegacyRedirect({ prefix }: { prefix: string }) {
  const location = useLocation()
  const rest = location.pathname.slice(prefix.length)
  return <Navigate to={`/app${prefix}${rest}${location.search}`} replace />
}

export default function App() {
  useEffect(() => {
    const mode = getStoredTheme()
    applyTheme(mode)
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/design"
          element={
            <Suspense fallback={<PageSpinner />}>
              <DesignPage />
            </Suspense>
          }
        />
        <Route
          path="/login"
          element={
            <Suspense fallback={<PageSpinner />}>
              <CrmProviders>
                <AuthenticatedRoutes mode="login" />
              </CrmProviders>
            </Suspense>
          }
        />
        <Route
          path="/app/*"
          element={
            <Suspense fallback={<PageSpinner />}>
              <CrmProviders>
                <AuthenticatedRoutes mode="app" />
              </CrmProviders>
            </Suspense>
          }
        />

        <Route path="/dashboard/*" element={<LegacyRedirect prefix="/dashboard" />} />
        <Route path="/customers/*" element={<LegacyRedirect prefix="/customers" />} />
        <Route path="/machines/*" element={<LegacyRedirect prefix="/machines" />} />
        <Route path="/installments/*" element={<LegacyRedirect prefix="/installments" />} />
        <Route path="/payments/*" element={<LegacyRedirect prefix="/payments" />} />
        <Route path="/documents/*" element={<LegacyRedirect prefix="/documents" />} />
        <Route path="/reminders/*" element={<LegacyRedirect prefix="/reminders" />} />
        <Route path="/settings/*" element={<LegacyRedirect prefix="/settings" />} />
        <Route path="/sales/*" element={<LegacyRedirect prefix="/sales" />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

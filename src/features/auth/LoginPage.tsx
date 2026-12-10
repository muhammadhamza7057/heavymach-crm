import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Wrench, Home, LogIn } from 'lucide-react'
import { useAuth } from './AuthContext'
import { Card, Stack, Row, Button, LinkButton } from '@/design/layout'
import { Input } from '@/design/primitives'
import { LanguageSwitch } from '@/design/LanguageSwitch'

export function LoginPage() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')

  const schema = z.object({
    email: z.string().email(t('login.emailError')),
    password: z.string().min(1, t('login.passwordError')),
  })
  type FormData = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setServerError('')
    try {
      await login(data.email, data.password)
      navigate('/app/dashboard', { replace: true })
    } catch (e) {
      if (e instanceof Error && e.message === 'DEACTIVATED') {
        setServerError(t('login.deactivated'))
      } else {
        setServerError(t('login.invalidCredentials'))
      }
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] flex flex-col">
      {/* Top Bar with Home link and Language switch */}
      <header className="h-[72px] px-4 sm:px-6 lg:px-8 flex items-center justify-between max-w-[1200px] w-full mx-auto">
        <LinkButton to="/" variant="secondary" size="sm" leftIcon={<Home size={18} />}>
          {t('login.homeLink')}
        </LinkButton>
        <LanguageSwitch />
      </header>

      {/* Centered Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <Card className="w-full max-w-md" padding="spacious">
          <Stack gap={24}>
            <Row gap={12}>
              <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--brand)] text-white shrink-0">
                <Wrench size={24} aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[var(--ink)] leading-tight">
                  {t('login.title')}
                </h1>
                <p className="text-[15px] text-[var(--ink-soft)] mt-0.5">
                  {t('login.subtitle')}
                </p>
              </div>
            </Row>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <Input
                label={t('login.email')}
                type="email"
                autoComplete="email"
                placeholder="tariq@heavymach.pk"
                {...register('email')}
                error={errors.email?.message}
              />

              <Input
                label={t('login.password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                {...register('password')}
                error={errors.password?.message}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[10px] text-[14px] font-semibold text-[var(--ink-soft)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    <span>{showPassword ? t('login.hidePassword') : t('login.showPassword')}</span>
                  </button>
                }
              />

              {serverError && (
                <div
                  role="alert"
                  className="rounded-[14px] bg-[var(--danger-bg)] border border-[var(--danger)]/20 px-4 py-3 text-[15px] font-medium text-[var(--danger-text)]"
                >
                  {serverError}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                loading={isSubmitting}
                leftIcon={<LogIn size={20} />}
                className="w-full"
              >
                {t('login.signIn')}
              </Button>
            </form>

            <p className="text-[14px] text-[var(--ink-soft)] text-center">
              {t('login.demoHint')}
            </p>
          </Stack>
        </Card>
      </main>
    </div>
  )
}

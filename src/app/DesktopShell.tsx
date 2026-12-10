import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  LayoutDashboard, Users, Wrench, CalendarCheck, CreditCard,
  FileText, Bell, Settings, Plus,
} from 'lucide-react'
import { cn } from '@/design/utils'
import { LinkButton } from '@/design/layout'
import { TopBar } from './TopBar'
import { AppRouter } from './AppRouter'

export function DesktopShell() {
  const { t } = useTranslation()

  const navItems = [
    { to: '/app/dashboard', icon: LayoutDashboard, label: t('app.nav.dashboard') },
    { to: '/app/customers', icon: Users, label: t('app.nav.customers') },
    { to: '/app/machines', icon: Wrench, label: t('app.nav.machines') },
    { to: '/app/installments', icon: CalendarCheck, label: t('app.nav.installments') },
    { to: '/app/payments', icon: CreditCard, label: t('app.nav.payments') },
    { to: '/app/documents', icon: FileText, label: t('app.nav.documents') },
    { to: '/app/reminders', icon: Bell, label: t('app.nav.reminders') },
    { to: '/app/settings', icon: Settings, label: t('app.nav.settings') },
  ]

  return (
    <div className="flex w-full h-[100dvh] bg-[var(--bg)] min-w-0">
      {/* Sidebar: 264px wide, 24px inner padding */}
      <aside className="w-[264px] shrink-0 flex flex-col border-e border-[var(--line)] bg-[var(--surface)] p-6 gap-6">
        {/* Logo & Business Name */}
        <NavLink to="/app/dashboard" className="flex items-center gap-3 min-h-[48px]">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--brand)] text-white shrink-0">
            <Wrench size={24} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-[17px] font-bold text-[var(--ink)] leading-tight truncate">
              {t('app.brandName')}
            </div>
            <div className="text-[14px] text-[var(--ink-soft)] leading-tight truncate">
              {t('app.brandSub')}
            </div>
          </div>
        </NavLink>

        {/* Nav */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto" aria-label="Main navigation">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 min-h-[48px] px-3.5 rounded-[14px] text-[16px] font-semibold transition-colors',
                  isActive
                    ? 'bg-[var(--brand-tint)] text-[var(--brand-text)]'
                    : 'text-[var(--ink-soft)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute start-0 top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-e-full bg-[var(--brand)]"
                      aria-hidden="true"
                    />
                  )}
                  <item.icon size={24} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Single big green New Sale button at bottom */}
        <div className="pt-4 border-t border-[var(--line)]">
          <LinkButton
            to="/app/sales/new"
            variant="primary"
            size="lg"
            className="w-full"
            leftIcon={<Plus size={24} strokeWidth={2} />}
          >
            {t('app.nav.newSale')}
          </LinkButton>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <TopBar />
        <main tabIndex={0} className="flex-1 overflow-y-auto min-w-0 focus:outline-none">
          <AppRouter />
        </main>
      </div>
    </div>
  )
}

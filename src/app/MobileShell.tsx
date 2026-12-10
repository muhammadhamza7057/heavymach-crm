import { useState, useEffect } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  LayoutDashboard, Users, Wrench, CalendarCheck, MoreHorizontal,
  CreditCard, FileText, Bell, Settings, X, Plus, UserPlus,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/design/utils'
import { Button } from '@/design/layout'
import { LanguageSwitch } from '@/design/LanguageSwitch'
import { TopBar } from './TopBar'
import { AppRouter } from './AppRouter'
import { useSearch } from './SearchContext'
import { useAppModals } from './AppModalsContext'

export function MobileShell() {
  const { t } = useTranslation()
  const [moreOpen, setMoreOpen] = useState(false)
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { sheetOpen } = useSearch()
  const { addCustomerOpen, anyOverlayOpen, openAddCustomer } = useAppModals()

  const navItems = [
    { to: '/app/dashboard', icon: LayoutDashboard, label: t('app.nav.home'), flex: 'flex-1' },
    { to: '/app/customers', icon: Users, label: t('app.nav.customers'), flex: 'flex-[1.08]' },
    { to: '/app/installments', icon: CalendarCheck, label: t('app.nav.installments'), flex: 'flex-[1.28]' },
    { to: '/app/machines', icon: Wrench, label: t('app.nav.machines'), flex: 'flex-[1.05]' },
  ]

  const moreItems = [
    { to: '/app/payments', icon: CreditCard, label: t('app.nav.payments') },
    { to: '/app/documents', icon: FileText, label: t('app.nav.documents') },
    { to: '/app/reminders', icon: Bell, label: t('app.nav.reminders') },
    { to: '/app/settings', icon: Settings, label: t('app.nav.settings') },
  ]

  const isMoreActive = moreItems.some(i => location.pathname.startsWith(i.to))

  // Hide FAB while keyboard or any sheet/dialog is open
  useEffect(() => {
    function onFocusIn(e: FocusEvent) {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        setKeyboardOpen(true)
      }
    }
    function onFocusOut() {
      setTimeout(() => {
        const tag = (document.activeElement as HTMLElement)?.tagName
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setKeyboardOpen(false)
        }
      }, 100)
    }
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  const isCustomerDetail = /^\/app\/customers\/[^/]+$/.test(location.pathname) && location.pathname !== '/app/customers/new'
  const isMachineDetail = /^\/app\/machines\/[^/]+$/.test(location.pathname) && location.pathname !== '/app/machines/new'

  const hideFabOnRoute =
    isCustomerDetail ||
    isMachineDetail ||
    location.pathname.startsWith('/app/sales/new') ||
    location.pathname.startsWith('/app/customers/new') ||
    location.pathname.startsWith('/app/machines/new') ||
    location.pathname.startsWith('/app/settings')

  const showFab = !hideFabOnRoute && !moreOpen && !sheetOpen && !addCustomerOpen && !anyOverlayOpen && !keyboardOpen

  function handleFabClick() {
    if (location.pathname.startsWith('/app/customers')) {
      openAddCustomer('')
    } else if (location.pathname.startsWith('/app/machines')) {
      navigate('/app/machines/new')
    } else {
      navigate('/app/sales/new')
    }
  }

  const fabMeta = location.pathname.startsWith('/app/customers')
    ? { label: t('app.topBar.addCustomer'), icon: <UserPlus size={20} strokeWidth={2} /> }
    : location.pathname.startsWith('/app/machines')
    ? { label: t('app.topBar.addMachine'), icon: <Plus size={22} strokeWidth={2} /> }
    : { label: t('app.nav.newSale'), icon: <Plus size={22} strokeWidth={2} /> }

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-[var(--bg)] min-w-0">
      <TopBar />
      <main tabIndex={0} className="flex-1 overflow-y-auto min-w-0 focus:outline-none">
        <AppRouter />
      </main>

      {/* Labeled Extended Floating Action Button */}
      {showFab && (
        <button
          type="button"
          onClick={handleFabClick}
          className="fixed end-4 z-40 inline-flex items-center gap-2 min-h-[48px] px-4 rounded-full bg-[var(--brand)] text-white text-[15px] font-semibold shadow-lg hover:bg-[var(--brand-hover)] transition-colors cursor-pointer"
          style={{ bottom: 'calc(72px + 16px + env(safe-area-inset-bottom))' }}
        >
          {fabMeta.icon}
          <span className="whitespace-nowrap">{fabMeta.label}</span>
        </button>
      )}

      {/* More Sheet */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
            />
            <motion.div
              className="fixed inset-x-0 z-50 bg-[var(--surface)] border-t border-[var(--line)] rounded-t-[28px] shadow-2xl"
              style={{
                bottom: 'calc(72px + env(safe-area-inset-bottom))',
                paddingBottom: '20px',
              }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            >
              <div className="flex justify-center pt-3 pb-2">
                <div className="h-1.5 w-12 rounded-full bg-[var(--line)]" />
              </div>
              <div className="flex items-center justify-between px-6 py-3">
                <span className="text-[18px] font-bold text-[var(--ink)]">{t('app.nav.more')}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<X size={18} />}
                  onClick={() => setMoreOpen(false)}
                >
                  {t('common.close')}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3 px-6 pb-3">
                {moreItems.map(item => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-[14px] min-h-[52px] px-4 py-3',
                        'border transition-colors',
                        isActive
                          ? 'bg-[var(--brand-tint)] border-[var(--brand)] text-[var(--brand-text)]'
                          : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)]'
                      )
                    }
                  >
                    <item.icon size={22} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
                    <span className="text-[15px] font-semibold truncate">{item.label}</span>
                  </NavLink>
                ))}
              </div>
              <div className="px-6 pt-2">
                <LanguageSwitch className="w-full" />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bottom Tab Bar (72px + safe area, 24px icons, >=13px semibold labels, active brand pill) */}
      <nav
        className="flex items-stretch border-t border-[var(--line)] bg-[var(--surface)] shrink-0 z-40"
        style={{
          minHeight: 'calc(72px + env(safe-area-inset-bottom))',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
        aria-label="Main navigation"
      >
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMoreOpen(false)}
            className={({ isActive }) =>
              cn(
                item.flex,
                'flex flex-col items-center justify-center gap-1 min-w-[44px] py-2 px-1 transition-colors',
                isActive ? 'text-[var(--brand-text)]' : 'text-[var(--ink-soft)]'
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'flex items-center justify-center h-8 px-3 rounded-full transition-colors',
                    isActive && 'bg-[var(--brand-tint)]'
                  )}
                >
                  <item.icon size={24} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="text-[13px] font-semibold leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMoreOpen(v => !v)}
          className={cn(
            'flex-1 flex flex-col items-center justify-center gap-1 min-w-[44px] py-2 px-1 transition-colors cursor-pointer',
            isMoreActive || moreOpen ? 'text-[var(--brand-text)]' : 'text-[var(--ink-soft)]'
          )}
          aria-expanded={moreOpen}
        >
          <span
            className={cn(
              'flex items-center justify-center h-8 px-3 rounded-full transition-colors',
              (isMoreActive || moreOpen) && 'bg-[var(--brand-tint)]'
            )}
          >
            <MoreHorizontal size={24} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="text-[13px] font-semibold leading-none whitespace-nowrap">
            {t('app.nav.more')}
          </span>
        </button>
      </nav>
    </div>
  )
}

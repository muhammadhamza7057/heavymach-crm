import { useState, useRef, useEffect, useMemo } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Search, X, UserPlus, Settings, LogOut, ChevronDown } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/features/auth/AuthContext'
import { Avatar, Button } from '@/design/primitives'
import { LanguageSwitch } from '@/design/LanguageSwitch'
import { cn } from '@/design/utils'
import { globalSearch } from '@/lib/search'
import { customerRepo, machineRepo, saleRepo } from '@/data/repositories/mock'
import type { SearchResult } from '@/data/types'
import { useSearch } from './SearchContext'
import { useAppModals } from './AppModalsContext'

const EMPTY_LIST: never[] = []

function useSearchData() {
  const { data: customers = EMPTY_LIST } = useQuery({ queryKey: ['customers'], queryFn: () => customerRepo.list() })
  const { data: machines = EMPTY_LIST } = useQuery({ queryKey: ['machines'], queryFn: () => machineRepo.list() })
  const { data: sales = EMPTY_LIST } = useQuery({ queryKey: ['sales'], queryFn: () => saleRepo.list() })
  return useMemo(() => ({ customers, machines, sales }), [customers, machines, sales])
}

function useMobilePageTitle() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  if (pathname.startsWith('/app/customers/new')) return t('customers.addTitle')
  if (pathname.startsWith('/app/customers/')) return t('customers.detail.title')
  if (pathname.startsWith('/app/customers')) return t('customers.title')
  if (pathname.startsWith('/app/machines/new')) return t('machines.addTitle')
  if (pathname.startsWith('/app/machines/')) return t('machines.title')
  if (pathname.startsWith('/app/machines')) return t('machines.title')
  if (pathname.startsWith('/app/installments')) return t('installments.title')
  if (pathname.startsWith('/app/payments')) return t('payments.title')
  if (pathname.startsWith('/app/documents')) return t('documents.title')
  if (pathname.startsWith('/app/reminders')) return t('reminders.title')
  if (pathname.startsWith('/app/settings')) return t('settings.title')
  if (pathname.startsWith('/app/sales/new')) return t('newSale.title')
  return t('dashboard.title')
}

export function TopBar() {
  const { t } = useTranslation()
  const { admin, logout } = useAuth()
  const navigate = useNavigate()
  const { query, setQuery, clearQuery, sheetOpen, setSheetOpen } = useSearch()
  const { openAddCustomer } = useAppModals()

  const [focused, setFocused] = useState(false)
  const [results, setResults] = useState<SearchResult[]>([])
  const [menuOpen, setMenuOpen] = useState(false)
  const desktopInputRef = useRef<HTMLInputElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const searchData = useSearchData()
  const mobileTitle = useMobilePageTitle()

  // Keyboard shortcut: / to focus search on desktop
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName)
      if (e.key === '/' && !isInput) {
        e.preventDefault()
        desktopInputRef.current?.focus()
      }
      if (e.key === 'Escape') {
        setFocused(false)
        setSheetOpen(false)
        setMenuOpen(false)
        desktopInputRef.current?.blur()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [setSheetOpen])

  // Close account menu when clicking outside
  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', onPointerDown)
      return () => document.removeEventListener('mousedown', onPointerDown)
    }
  }, [menuOpen])

  // Autofocus mobile sheet search input
  useEffect(() => {
    if (sheetOpen) {
      setTimeout(() => mobileInputRef.current?.focus(), 60)
    }
  }, [sheetOpen])

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults(prev => (prev.length === 0 ? prev : []))
      return
    }
    const timer = setTimeout(() => {
      setResults(globalSearch(query, searchData))
    }, 100)
    return () => clearTimeout(timer)
  }, [query, searchData])

  function handleResultClick(result: SearchResult) {
    const dest = result.url.startsWith('/app') ? result.url : `/app${result.url}`
    navigate(dest)
    clearQuery()
    setFocused(false)
    setSheetOpen(false)
  }

  const grouped = {
    customer: results.filter(r => r.type === 'customer'),
    machine: results.filter(r => r.type === 'machine'),
  }

  const adminFirstName = admin?.name.split(' ')[0] ?? t('app.topBar.accountMenu')

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 h-[72px] px-4 sm:px-6 lg:px-8 border-b border-[var(--line)] bg-[var(--surface)] shrink-0">
        {/* Mobile Page Title */}
        <div className="lg:hidden min-w-0 flex-1">
          <p className="text-[18px] font-bold text-[var(--ink)] truncate">{mobileTitle}</p>
        </div>

        {/* Desktop Global Search (only search box on screen) */}
        <div className="hidden lg:block relative flex-1 max-w-[560px] min-w-0">
          <div
            className={cn(
              'flex items-center gap-2.5 h-12 px-4 rounded-[14px] border transition-colors',
              focused
                ? 'border-[var(--accent)] bg-[var(--surface)] ring-2 ring-[var(--accent)]/20'
                : 'border-[var(--line)] bg-[var(--surface-soft)]'
            )}
          >
            <Search size={20} className="text-[var(--ink-soft)] shrink-0" aria-hidden="true" />
            <input
              ref={desktopInputRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 200)}
              placeholder={t('app.topBar.searchPlaceholder')}
              dir="auto"
              className="flex-1 bg-transparent text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-faint)] outline-none min-w-0"
              aria-label={t('app.topBar.searchPlaceholder')}
              aria-autocomplete="list"
            />
            {query && (
              <button
                type="button"
                onClick={clearQuery}
                className="inline-flex items-center gap-1 min-h-[44px] min-w-[44px] px-2.5 rounded-[10px] text-[14px] font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
                <span>{t('app.topBar.clearSearch')}</span>
              </button>
            )}
            {!focused && !query && (
              <span
                className="hidden lg:inline-flex items-center justify-center h-6 px-2 rounded-[6px] text-[14px] font-semibold text-[var(--ink-soft)] bg-[var(--surface)] border border-[var(--line)] shrink-0"
                aria-hidden="true"
              >
                /
              </span>
            )}
          </div>

          {/* Desktop Search Dropdown */}
          <AnimatePresence>
            {focused && (
              <motion.div
                className="absolute top-full mt-2 inset-x-0 z-50 bg-[var(--surface)] rounded-[20px] border border-[var(--line)] shadow-2xl overflow-hidden"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.14 }}
              >
                {!query.trim() ? (
                  <div className="p-4 text-[14px] text-[var(--ink-soft)] text-center">
                    {t('app.topBar.searchHint')}
                  </div>
                ) : results.length === 0 ? (
                  <div className="p-4 space-y-3">
                    <p className="text-[15px] text-[var(--ink-soft)]">
                      {t('app.topBar.noResults', { query })}
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<UserPlus size={18} />}
                      onMouseDown={e => {
                        e.preventDefault()
                        setFocused(false)
                        openAddCustomer(query)
                      }}
                    >
                      {t('app.topBar.addCustomerNamed', { query })}
                    </Button>
                  </div>
                ) : (
                  <div className="max-h-[420px] overflow-y-auto divide-y divide-[var(--line)]">
                    {grouped.customer.length > 0 && (
                      <SearchSection
                        title={t('app.topBar.customersGroup')}
                        items={grouped.customer}
                        onSelect={handleResultClick}
                      />
                    )}
                    {grouped.machine.length > 0 && (
                      <SearchSection
                        title={t('app.topBar.machinesGroup')}
                        items={grouped.machine}
                        onSelect={handleResultClick}
                      />
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Mobile Search Button */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[14px] border border-[var(--line)] bg-[var(--surface-soft)] text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--line)] transition-colors cursor-pointer"
          >
            <Search size={18} aria-hidden="true" />
            <span>{t('app.topBar.searchAction')}</span>
          </button>

          {/* Desktop Language Switch */}
          <div className="hidden lg:block">
            <LanguageSwitch />
          </div>

          {/* Desktop Add Customer (Secondary button, single place on desktop) */}
          <div className="hidden lg:block">
            <Button
              variant="secondary"
              size="md"
              leftIcon={<UserPlus size={20} />}
              onClick={() => openAddCustomer('')}
            >
              {t('app.topBar.addCustomer')}
            </Button>
          </div>

          {/* Admin Avatar Menu */}
          {admin && (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen(v => !v)}
                className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-1.5 lg:px-2.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-soft)] transition-colors cursor-pointer"
                aria-expanded={menuOpen}
              >
                <Avatar src={admin.avatarUrl} name={admin.name} size="sm" />
                <span className="hidden xl:inline text-[14px] font-semibold text-[var(--ink)]">
                  {adminFirstName}
                </span>
                <span className="sr-only">{t('app.topBar.accountMenu')}</span>
                <ChevronDown size={16} className="hidden sm:inline text-[var(--ink-soft)]" aria-hidden="true" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    className="absolute end-0 top-full mt-2 z-50 w-64 bg-[var(--surface)] rounded-[20px] border border-[var(--line)] shadow-xl overflow-hidden"
                    initial={{ opacity: 0, scale: 0.96, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -4 }}
                    transition={{ duration: 0.12 }}
                  >
                    <div className="px-4 py-3 border-b border-[var(--line)]">
                      <p className="text-[15px] font-semibold text-[var(--ink)] truncate">{admin.name}</p>
                      <p className="text-[14px] text-[var(--ink-soft)] truncate">{admin.email}</p>
                    </div>
                    <div className="p-2 space-y-1">
                      <div className="lg:hidden pb-1">
                        <LanguageSwitch className="w-full justify-start" />
                      </div>
                      <Link
                        to="/app/settings"
                        className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-[12px] text-[15px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-colors"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Settings size={18} aria-hidden="true" />
                        <span>{t('app.nav.settings')}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false)
                          logout()
                        }}
                        className="flex w-full items-center gap-2.5 min-h-[44px] px-3 rounded-[12px] text-[15px] font-semibold text-[var(--danger-text)] hover:bg-[var(--danger-bg)] transition-colors cursor-pointer"
                      >
                        <LogOut size={18} aria-hidden="true" />
                        <span>{t('app.topBar.signOut')}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Full-screen Search Sheet */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-[var(--surface)] lg:hidden"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.16 }}
          >
            <div className="flex items-center gap-2 p-4 border-b border-[var(--line)]">
              <div className="flex flex-1 items-center gap-2 min-h-[48px] px-3.5 rounded-[14px] border border-[var(--accent)] bg-[var(--surface-soft)] min-w-0">
                <Search size={20} className="text-[var(--ink-soft)] shrink-0" aria-hidden="true" />
                <input
                  ref={mobileInputRef}
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={t('app.topBar.searchPlaceholder')}
                  dir="auto"
                  className="flex-1 bg-transparent text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-faint)] outline-none min-w-0"
                  aria-label={t('app.topBar.searchPlaceholder')}
                />
                {query && (
                  <button
                    type="button"
                    onClick={clearQuery}
                    className="inline-flex items-center gap-1 min-h-[44px] min-w-[44px] px-2 rounded-[10px] text-[14px] font-semibold text-[var(--ink-soft)]"
                  >
                    <X size={16} aria-hidden="true" />
                    <span>{t('app.topBar.clearSearch')}</span>
                  </button>
                )}
              </div>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<X size={18} />}
                onClick={() => setSheetOpen(false)}
              >
                {t('common.close')}
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {!query.trim() ? (
                <p className="text-[15px] text-[var(--ink-soft)] text-center py-8">
                  {t('app.topBar.searchHint')}
                </p>
              ) : results.length === 0 ? (
                <div className="space-y-4 py-4">
                  <p className="text-[16px] text-[var(--ink-soft)]">
                    {t('app.topBar.noResults', { query })}
                  </p>
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    leftIcon={<UserPlus size={20} />}
                    onClick={() => {
                      setSheetOpen(false)
                      openAddCustomer(query)
                    }}
                  >
                    {t('app.topBar.addCustomerNamed', { query })}
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)] rounded-[20px] border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
                  {grouped.customer.length > 0 && (
                    <SearchSection
                      title={t('app.topBar.customersGroup')}
                      items={grouped.customer}
                      onSelect={handleResultClick}
                    />
                  )}
                  {grouped.machine.length > 0 && (
                    <SearchSection
                      title={t('app.topBar.machinesGroup')}
                      items={grouped.machine}
                      onSelect={handleResultClick}
                    />
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function SearchSection({
  title,
  items,
  onSelect,
}: {
  title: string
  items: SearchResult[]
  onSelect: (r: SearchResult) => void
}) {
  return (
    <div>
      <div className="px-4 py-2.5 text-[14px] font-semibold text-[var(--ink-soft)] bg-[var(--surface-soft)]">
        {title}
      </div>
      <div className="divide-y divide-[var(--line)]">
        {items.map(item => (
          <button
            key={item.id}
            type="button"
            className="flex items-center gap-3 w-full min-h-[56px] px-4 py-3 hover:bg-[var(--surface-soft)] transition-colors text-start cursor-pointer"
            onMouseDown={() => onSelect(item)}
            onClick={() => onSelect(item)}
          >
            <Avatar src={item.photoUrl} name={item.primaryText} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold text-[var(--ink)] truncate" dir="auto">
                {item.primaryText}
              </p>
              <p className="text-[14px] text-[var(--ink-soft)] truncate">
                {item.secondaryText}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

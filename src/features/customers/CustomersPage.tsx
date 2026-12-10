import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Users, AlertCircle, CheckCircle2, ArrowRight, Phone, UserPlus, Search } from 'lucide-react'
import { customerRepo, saleRepo, installmentRepo, paymentRepo } from '@/data/repositories/mock'
import {
  Page, PageHeader, Card, Stack, SegmentedControl, StatusChip, Money,
  LinkButton, AnchorButton, Button,
} from '@/design/layout'
import { Avatar, Skeleton, EmptyState } from '@/design/primitives'
import { deriveInstallmentStatuses } from '@/lib/installments'
import { normalizeForSearch } from '@/lib/search'
import { useSearch } from '@/app/SearchContext'
import { useAppModals } from '@/app/AppModalsContext'

type CustomerFilter = 'all' | 'late' | 'paid-up'

export function CustomersPage() {
  const { t } = useTranslation()
  const { query } = useSearch()
  const { openAddCustomer } = useAppModals()
  const [filter, setFilter] = useState<CustomerFilter>('all')

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customerRepo.list(),
  })
  const { data: sales = [] } = useQuery({
    queryKey: ['sales'],
    queryFn: () => saleRepo.list(),
  })
  const { data: allInst = [] } = useQuery({
    queryKey: ['installments'],
    queryFn: () => installmentRepo.listAll(),
  })
  const { data: allPay = [] } = useQuery({
    queryKey: ['payments'],
    queryFn: () => paymentRepo.listAll(),
  })

  const withStatus = useMemo(() => {
    return customers.map(cust => {
      const custSales = sales.filter(s => s.customerId === cust.id && s.status !== 'completed')
      let pending = 0
      let hasLate = false
      for (const sale of custSales) {
        const inst = allInst.filter(i => i.saleId === sale.id)
        const pays = allPay.filter(p => p.saleId === sale.id)
        const statuses = deriveInstallmentStatuses(inst, pays)
        pending += statuses.reduce((s, i) => s + i.remainingAmount, 0)
        if (statuses.some(i => i.status === 'overdue')) hasLate = true
      }
      return { ...cust, pendingAmount: pending, hasLate }
    })
  }, [customers, sales, allInst, allPay])

  const searched = useMemo(() => {
    const q = normalizeForSearch(query)
    if (!q) return withStatus
    return withStatus.filter(c => {
      return (
        normalizeForSearch(c.name).includes(q) ||
        (c.nameUrdu && c.nameUrdu.includes(query.trim())) ||
        c.phone.replace(/\s+/g, '').includes(query.replace(/\s+/g, '')) ||
        c.city.toLowerCase().includes(q)
      )
    })
  }, [withStatus, query])

  const lateCount = searched.filter(c => c.hasLate).length
  const paidUpCount = searched.filter(c => !c.hasLate).length

  const filtered = searched.filter(c => {
    if (filter === 'late') return c.hasLate
    if (filter === 'paid-up') return !c.hasLate
    return true
  })

  return (
    <Page bottomPad="app-fab">
      {/* No Add Customer button in PageHeader (TopBar on desktop, extended FAB on mobile) */}
      <PageHeader
        title={t('customers.title')}
        subtitle={t('customers.subtitle', { count: customers.length })}
      />

      <SegmentedControl
        value={filter}
        onChange={setFilter}
        tone="brand"
        ariaLabel={t('customers.title')}
        options={[
          {
            value: 'all',
            label: t('customers.filterAll'),
            count: searched.length,
            icon: <Users size={18} aria-hidden="true" />,
          },
          {
            value: 'late',
            label: t('customers.filterLate'),
            count: lateCount,
            icon: <AlertCircle size={18} aria-hidden="true" />,
          },
          {
            value: 'paid-up',
            label: t('customers.filterPaidUp'),
            count: paidUpCount,
            icon: <CheckCircle2 size={18} aria-hidden="true" />,
          },
        ]}
      />

      {isLoading ? (
        <Stack gap={12}>
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-24 rounded-[20px]" />
          ))}
        </Stack>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search size={28} />}
          title={
            query
              ? t('customers.emptySearchTitle', { query })
              : t('customers.emptyTitle')
          }
          description={
            query ? t('customers.emptySearchDesc') : t('customers.emptyDesc')
          }
          action={
            <Button
              variant="primary"
              size="lg"
              leftIcon={<UserPlus size={20} />}
              onClick={() => openAddCustomer(query)}
            >
              {t('app.topBar.addCustomer')}
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop Table (xl: 1280px+ where table has 952px+ width) */}
          <div className="hidden xl:block">
            <Card padding="none" clip>
              <table className="w-full text-start border-collapse table-fixed">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--surface-soft)]">
                    <th className="sticky top-0 text-start px-5 py-4 text-[14px] font-semibold text-[var(--ink-soft)]">
                      {t('customers.colCustomer')}
                    </th>
                    <th className="sticky top-0 text-start px-3 py-4 text-[14px] font-semibold text-[var(--ink-soft)] w-[155px]">
                      {t('customers.colPhone')}
                    </th>
                    <th className="sticky top-0 text-start px-3 py-4 text-[14px] font-semibold text-[var(--ink-soft)] w-[115px]">
                      {t('customers.colCity')}
                    </th>
                    <th className="sticky top-0 text-end px-3 py-4 text-[14px] font-semibold text-[var(--ink-soft)] w-[145px]">
                      {t('customers.colToReceive')}
                    </th>
                    <th className="sticky top-0 text-start px-3 py-4 text-[14px] font-semibold text-[var(--ink-soft)] w-[125px]">
                      {t('customers.colStatus')}
                    </th>
                    <th className="sticky top-0 text-end px-5 py-4 text-[14px] font-semibold text-[var(--ink-soft)] w-[110px]">
                      {t('customers.colAction')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {filtered.map(customer => (
                    <tr
                      key={customer.id}
                      className="hover:bg-[var(--surface-soft)] transition-colors"
                    >
                      <td className="px-5 py-4 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={customer.name} src={customer.photoUrl} size="48" />
                          <div className="min-w-0 flex-1">
                            <p
                              className="text-[17px] font-semibold text-[var(--ink)] truncate"
                              dir="auto"
                            >
                              {customer.name}
                            </p>
                            {customer.nameUrdu && customer.nameUrdu !== customer.name && (
                              <p className="text-[14px] text-[var(--ink-soft)] truncate" dir="rtl">
                                {customer.nameUrdu}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 text-[15px] text-[var(--ink-soft)] whitespace-nowrap">
                        <span dir="ltr">{customer.phone}</span>
                      </td>
                      <td className="px-3 py-4 text-[15px] text-[var(--ink-soft)] truncate">
                        {customer.city}
                      </td>
                      <td className="px-3 py-4 text-end">
                        <Money
                          amount={customer.pendingAmount}
                          size="row"
                          className={
                            customer.pendingAmount > 0
                              ? 'text-[var(--ink)]'
                              : 'text-[var(--brand-text)]'
                          }
                        />
                      </td>
                      <td className="px-3 py-4">
                        {customer.hasLate ? (
                          <StatusChip variant="late" label={t('status.late')} />
                        ) : (
                          <StatusChip variant="paid" label={t('status.paidUp')} />
                        )}
                      </td>
                      <td className="px-5 py-4 text-end">
                        <LinkButton
                          to={`/app/customers/${customer.id}`}
                          variant="secondary"
                          size="sm"
                          rightIcon={<ArrowRight size={18} className="rtl:rotate-180" />}
                        >
                          {t('common.view')}
                        </LinkButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          {/* Mobile & Tablet Cards (< 1280px) */}
          <div className="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map(customer => (
              <Card key={customer.id} padding="compact" className="space-y-3">
                <div className="flex items-start gap-3">
                  <Avatar name={customer.name} src={customer.photoUrl} size="48" />
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-[18px] font-semibold text-[var(--ink)] leading-snug truncate"
                      dir="auto"
                    >
                      {customer.name}
                    </p>
                    <p className="text-[14px] text-[var(--ink-soft)] truncate">
                      {customer.city}
                    </p>
                  </div>
                  <div className="hidden min-[440px]:block text-end shrink-0">
                    <Money
                      amount={customer.pendingAmount}
                      size="row"
                      className={
                        customer.pendingAmount > 0
                          ? 'text-[var(--ink)]'
                          : 'text-[var(--brand-text)]'
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {customer.hasLate ? (
                    <StatusChip variant="late" label={t('status.late')} />
                  ) : (
                    <StatusChip variant="paid" label={t('status.paidUp')} />
                  )}
                  <div className="min-[440px]:hidden text-end">
                    <Money
                      amount={customer.pendingAmount}
                      size="row"
                      className={
                        customer.pendingAmount > 0
                          ? 'text-[var(--ink)]'
                          : 'text-[var(--brand-text)]'
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--line)]">
                  <AnchorButton
                    href={`tel:${customer.phone.replace(/\s+/g, '')}`}
                    variant="secondary"
                    size="sm"
                    leftIcon={<Phone size={18} />}
                  >
                    {t('actions.call')}
                  </AnchorButton>
                  <LinkButton
                    to={`/app/customers/${customer.id}`}
                    variant="secondary"
                    size="sm"
                    rightIcon={<ArrowRight size={18} className="rtl:rotate-180" />}
                  >
                    {t('common.view')}
                  </LinkButton>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </Page>
  )
}

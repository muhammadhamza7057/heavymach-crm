import { useState, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Banknote, CheckCircle2, AlertCircle, Users, Clock, MessageSquare,
  Wallet, ChevronDown, ArrowRight, FileWarning, CreditCard, Wrench,
} from 'lucide-react'
import {
  dashboardRepo, saleRepo, customerRepo, machineRepo, installmentRepo, paymentRepo, settingsRepo,
} from '@/data/repositories/mock'
import {
  Page, Section, Card, Stack, Row, Button, LinkButton, AnchorButton,
  StatusChip, Money, SegmentedControl, DataRow,
} from '@/design/layout'
import { Avatar, Progress, Skeleton, EmptyState } from '@/design/primitives'
import { groupAttentionInstallmentsByCustomer } from '@/lib/dashboard'
import { deriveInstallmentStatuses } from '@/lib/installments'
import { buildReminderWhatsAppUrl } from '@/lib/whatsapp'
import { formatMoney } from '@/lib/money'
import { formatDateLong, formatDateShort, formatMonthYear } from '@/lib/dates'
import { CollectPaymentSheet } from '@/features/installments/CollectPaymentSheet'
import type { InstallmentWithStatus, Sale } from '@/data/types'
import { cn } from '@/design/utils'

type AttentionTab = 'late' | 'today' | 'soon'

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardRepo.getStats(),
    refetchInterval: 60000,
  })
  const { data: sales = [] } = useQuery({ queryKey: ['sales'], queryFn: () => saleRepo.list() })
  const { data: customers = [] } = useQuery({ queryKey: ['customers'], queryFn: () => customerRepo.list() })
  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: () => machineRepo.list() })
  const { data: allInstallments = [] } = useQuery({ queryKey: ['installments'], queryFn: () => installmentRepo.listAll() })
  const { data: allPayments = [] } = useQuery({ queryKey: ['payments'], queryFn: () => paymentRepo.listAll() })
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => settingsRepo.get() })

  const [attentionTab, setAttentionTab] = useState<AttentionTab>('late')
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Record<string, boolean>>({})
  const [showAll, setShowAll] = useState(false)
  const [mobileMissingOpen, setMobileMissingOpen] = useState(false)
  const [mobileRecentOpen, setMobileRecentOpen] = useState(false)
  const [collecting, setCollecting] = useState<{
    installment: InstallmentWithStatus
    sale: Sale
    customerName: string
  } | null>(null)

  const lateGroups = useMemo(
    () => groupAttentionInstallmentsByCustomer(stats?.overdueInstallments ?? [], sales, customers, machines),
    [stats?.overdueInstallments, sales, customers, machines]
  )
  const todayGroups = useMemo(
    () => groupAttentionInstallmentsByCustomer(stats?.dueTodayInstallments ?? [], sales, customers, machines),
    [stats?.dueTodayInstallments, sales, customers, machines]
  )
  const soonGroups = useMemo(
    () => groupAttentionInstallmentsByCustomer(stats?.dueSoonInstallments ?? [], sales, customers, machines),
    [stats?.dueSoonInstallments, sales, customers, machines]
  )

  const activeGroups =
    attentionTab === 'late' ? lateGroups : attentionTab === 'today' ? todayGroups : soonGroups
  const visibleGroups = showAll ? activeGroups : activeGroups.slice(0, 6)

  const totalExpectedThisMonth = (stats?.toCollectThisMonth ?? 0) + (stats?.collectedThisMonth ?? 0)
  const collectionPct = totalExpectedThisMonth > 0
    ? Math.min(100, Math.round(((stats?.collectedThisMonth ?? 0) / totalExpectedThisMonth) * 100))
    : 0
  const remainingPct = Math.max(0, 100 - collectionPct)

  const today = new Date()
  const shopName = settings?.shopName ?? 'HeavyMach Dealers'

  function toggleExpand(customerId: string) {
    setExpandedCustomerIds(prev => ({ ...prev, [customerId]: !prev[customerId] }))
  }

  function openCollectFor(installment: InstallmentWithStatus, sale: Sale, customerName: string) {
    setCollecting({ installment, sale, customerName })
  }

  const collectingAllInstallments = useMemo(() => {
    if (!collecting) return []
    const inst = allInstallments.filter(i => i.saleId === collecting.sale.id)
    const pays = allPayments.filter(p => p.saleId === collecting.sale.id)
    return deriveInstallmentStatuses(inst, pays)
  }, [collecting, allInstallments, allPayments])

  return (
    <Page bottomPad="app-fab">
      {/* Today Strip */}
      <div className="space-y-1">
        <h1 className="text-[26px] lg:text-[32px] font-bold tracking-tight text-[var(--ink)] leading-tight">
          {t('dashboard.todayDate', { date: formatDateLong(today, i18n.language) })}
        </h1>
        <p className="text-[16px] text-[var(--ink-soft)]">
          {t('dashboard.todaySummary', {
            dueToday: stats?.dueTodayInstallments.length ?? 0,
            late: stats?.overdueInstallments.length ?? 0,
          })}
        </p>
      </div>

      {/* Dark Summary Panel */}
      <section
        aria-label={t('dashboard.monthOverview', { month: formatMonthYear(today, i18n.language) })}
        className="night-panel-gradient rounded-[28px] p-6 lg:p-8 space-y-6"
      >
        <p className="text-[15px] font-semibold text-[var(--on-night-soft)]">
          {t('dashboard.monthOverview', { month: formatMonthYear(today, i18n.language) })}
        </p>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-32 rounded-[16px] bg-[var(--night-panel)]" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
              {/* 1. Money to receive this month */}
              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-[var(--on-night)]">
                    <Banknote size={18} aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-medium text-[var(--on-night-soft)] leading-snug">
                    {t('dashboard.moneyToReceive')}
                  </span>
                </div>
                <div>
                  <Money
                    amount={stats?.toCollectThisMonth ?? 0}
                    size="kpi"
                    compact
                    align="start"
                    className="text-[var(--on-night)]"
                  />
                </div>
                <p className="text-[14px] text-[var(--on-night-soft)] tabular-nums" dir="ltr">
                  {formatMoney(stats?.toCollectThisMonth ?? 0)}
                </p>
              </div>

              {/* 2. Money received this month */}
              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--brand)]/30 text-[var(--on-night-brand)]">
                    <CheckCircle2 size={18} aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-medium text-[var(--on-night-soft)] leading-snug">
                    {t('dashboard.moneyReceived')}
                  </span>
                </div>
                <div>
                  <Money
                    amount={stats?.collectedThisMonth ?? 0}
                    size="kpi"
                    compact
                    align="start"
                    className="text-[var(--on-night-brand)]"
                  />
                </div>
                <p className="text-[14px] text-[var(--on-night-soft)]">
                  {t('dashboard.ofTargetPct', { pct: collectionPct })}
                </p>
              </div>

              {/* 3. Late money */}
              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--on-night-danger-bg)] text-[var(--on-night-danger)]">
                    <AlertCircle size={18} aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-medium text-[var(--on-night-soft)] leading-snug">
                    {t('dashboard.lateMoney')}
                  </span>
                </div>
                <div>
                  <Money
                    amount={stats?.overdueAmount ?? 0}
                    size="kpi"
                    compact
                    align="start"
                    className="text-[var(--on-night-danger)]"
                  />
                </div>
                <p className="text-[14px] text-[var(--on-night-soft)]">
                  {t('dashboard.latePaymentsSub', { count: stats?.overdueInstallments.length ?? 0 })}
                </p>
              </div>

              {/* 4. Customers */}
              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-[var(--on-night)]">
                    <Users size={18} aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-medium text-[var(--on-night-soft)] leading-snug">
                    {t('dashboard.customersCount')}
                  </span>
                </div>
                <p className="text-[26px] sm:text-[30px] xl:text-[40px] font-bold leading-none text-[var(--on-night)] tabular-nums">
                  {stats?.totalCustomers ?? 0}
                </p>
                <p className="text-[14px] text-[var(--on-night-soft)]">
                  {t('dashboard.activeAccounts')}
                </p>
              </div>
            </div>

            {/* Progress Bar clear of edges with percentage at end */}
            <div className="space-y-2">
              <div className="flex items-center gap-4">
                <Progress
                  value={collectionPct}
                  className="flex-1 h-2.5 bg-[var(--night-panel)]"
                  indicatorClassName="bg-[var(--on-night-brand)]"
                  ariaLabel={t('dashboard.moneyReceived')}
                />
                <span className="text-[16px] font-bold text-[var(--on-night)] tabular-nums shrink-0">
                  {collectionPct}%
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 flex-wrap text-[14px] text-[var(--on-night-soft)]">
                <span>
                  {t('dashboard.receivedLabel')}: <strong className="text-[var(--on-night)] tabular-nums">{formatMoney(stats?.collectedThisMonth ?? 0)}</strong>
                </span>
                <span>
                  {t('dashboard.expectedLabel')}: <strong className="text-[var(--on-night)] tabular-nums">{formatMoney(totalExpectedThisMonth)}</strong>
                </span>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Main Content + Desktop Right Column */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 lg:gap-8 items-start">
        {/* Needs Attention */}
        <Section title={t('dashboard.needsAttention')}>
          <SegmentedControl
            value={attentionTab}
            onChange={v => {
              setAttentionTab(v)
              setShowAll(false)
            }}
            tone="brand"
            ariaLabel={t('dashboard.needsAttention')}
            options={[
              {
                value: 'late',
                label: t('dashboard.tabLate'),
                count: lateGroups.length,
                icon: <AlertCircle size={18} aria-hidden="true" />,
              },
              {
                value: 'today',
                label: t('dashboard.tabDueToday'),
                count: todayGroups.length,
                icon: <Clock size={18} aria-hidden="true" />,
              },
              {
                value: 'soon',
                label: t('dashboard.tabDueSoon'),
                count: soonGroups.length,
                icon: <CheckCircle2 size={18} aria-hidden="true" />,
              },
            ]}
          />

          {isLoading ? (
            <Stack gap={12}>
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-24 rounded-[20px]" />
              ))}
            </Stack>
          ) : activeGroups.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 size={28} />}
              title={
                attentionTab === 'late'
                  ? t('dashboard.emptyLate')
                  : attentionTab === 'today'
                  ? t('dashboard.emptyDueToday')
                  : t('dashboard.emptyDueSoon')
              }
            />
          ) : (
            <Stack gap={12} className="@container">
              <div className="space-y-3 @[800px]:space-y-0 @[800px]:rounded-[20px] @[800px]:border @[800px]:border-[var(--line)] @[800px]:bg-[var(--surface)] @[800px]:overflow-hidden @[800px]:[box-shadow:var(--shadow-card)]">
                {visibleGroups.map(group => {
                  const isExpanded = !!expandedCustomerIds[group.customer.id]
                  const subtitle =
                    group.count > 1
                      ? `${group.machineNames.join(', ')} · ${
                          attentionTab === 'late'
                            ? t('dashboard.paymentsLateCount', { count: group.count })
                            : t('dashboard.paymentsDueCount', { count: group.count })
                        }`
                      : `${group.machineNames[0]} · ${t('common.installmentNum', {
                          num: group.primaryInstallment.installmentNumber,
                        })}`

                  const statusChip =
                    attentionTab === 'late' ? (
                      <StatusChip
                        variant="late"
                        label={t('common.days', { count: group.oldestDaysLate })}
                      />
                    ) : attentionTab === 'today' ? (
                      <StatusChip variant="dueSoon" label={t('dashboard.tabDueToday')} />
                    ) : (
                      <StatusChip variant="dueSoon" label={t('status.dueSoon')} />
                    )

                  const waUrl = buildReminderWhatsAppUrl(
                    group.customer,
                    group.primaryInstallment,
                    shopName,
                    i18n.language
                  )

                  return (
                    <DataRow
                      key={group.customer.id}
                      avatar={
                        <Avatar
                          name={group.customer.name}
                          src={group.customer.photoUrl}
                          size="48"
                        />
                      }
                      title={group.customer.name}
                      subtitle={subtitle}
                      status={statusChip}
                      amount={group.totalRemaining}
                      amountLabel={formatDateShort(group.earliestDueDate, i18n.language)}
                      expanded={isExpanded}
                      onRowClick={() => toggleExpand(group.customer.id)}
                      expandLabel={group.customer.name}
                      actions={
                        <>
                          <AnchorButton
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="secondary"
                            size="sm"
                            leftIcon={<MessageSquare size={18} />}
                          >
                            {t('actions.remind')}
                          </AnchorButton>
                          <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<Wallet size={18} />}
                            onClick={() =>
                              openCollectFor(
                                group.primaryInstallment,
                                group.primarySale,
                                group.customer.name
                              )
                            }
                          >
                            {t('actions.receivePayment')}
                          </Button>
                        </>
                      }
                      expandedContent={
                        <div className="space-y-2.5">
                          {group.items.map(item => (
                            <div
                              key={item.installment.id}
                              className="flex items-center justify-between gap-3 flex-wrap rounded-[14px] border border-[var(--line)] bg-[var(--surface)] px-4 py-3"
                            >
                              <div className="min-w-0">
                                <p className="text-[15px] font-semibold text-[var(--ink)]">
                                  {item.machine.brand} {item.machine.model} ·{' '}
                                  {t('common.installmentNum', {
                                    num: item.installment.installmentNumber,
                                  })}
                                </p>
                                <p className="text-[14px] text-[var(--ink-soft)]">
                                  {formatDateShort(item.installment.dueDate, i18n.language)}
                                  {item.installment.daysLate
                                    ? ` · ${t('dashboard.oldestDaysLate', {
                                        days: item.installment.daysLate,
                                      })}`
                                    : ''}
                                </p>
                              </div>
                              <Row gap={12}>
                                <Money
                                  amount={item.installment.remainingAmount}
                                  size="md"
                                  className="text-[var(--ink)]"
                                />
                                <Button
                                  variant="primary"
                                  size="sm"
                                  leftIcon={<Wallet size={18} />}
                                  onClick={() =>
                                    openCollectFor(
                                      item.installment,
                                      item.sale,
                                      group.customer.name
                                    )
                                  }
                                >
                                  {t('actions.receivePayment')}
                                </Button>
                              </Row>
                            </div>
                          ))}
                          <div className="pt-1">
                            <LinkButton
                              to={`/app/customers/${group.customer.id}`}
                              variant="quiet"
                              size="sm"
                              rightIcon={<ArrowRight size={18} className="rtl:rotate-180" />}
                            >
                              {t('common.view')}
                            </LinkButton>
                          </div>
                        </div>
                      }
                    />
                  )
                })}
              </div>

              {activeGroups.length > 6 && (
                <div className="flex justify-center pt-1">
                  <Button
                    variant="secondary"
                    size="md"
                    leftIcon={
                      <ChevronDown
                        size={18}
                        className={cn('transition-transform', showAll && 'rotate-180')}
                      />
                    }
                    onClick={() => setShowAll(v => !v)}
                  >
                    {showAll
                      ? t('common.showLess')
                      : t('common.showMore', { count: activeGroups.length })}
                  </Button>
                </div>
              )}
            </Stack>
          )}
        </Section>

        {/* Right Column (Desktop always open, Mobile/Tablet collapsed accordions) */}
        <aside className="space-y-6 min-w-0">
          {/* Missing Papers */}
          <div className="hidden xl:block">
            <MissingPapersSection stats={stats} />
          </div>
          <div className="xl:hidden">
            <Card padding="none" clip>
              <button
                type="button"
                onClick={() => setMobileMissingOpen(v => !v)}
                aria-expanded={mobileMissingOpen}
                className="flex items-center justify-between w-full min-h-[56px] px-4 py-3 text-start cursor-pointer hover:bg-[var(--surface-soft)] transition-colors"
              >
                <Row gap={12}>
                  <FileWarning size={20} className="text-[var(--warn-text)] shrink-0" aria-hidden="true" />
                  <span className="text-[17px] font-semibold text-[var(--ink)]">
                    {t('dashboard.missingPapers')} ({stats?.incompleteSales.length ?? 0})
                  </span>
                </Row>
                <ChevronDown
                  size={20}
                  className={cn('text-[var(--ink-soft)] transition-transform', mobileMissingOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
              {mobileMissingOpen && (
                <div className="border-t border-[var(--line)]">
                  <MissingPapersList stats={stats} />
                </div>
              )}
            </Card>
          </div>

          {/* Recent Payments */}
          <div className="hidden xl:block">
            <RecentPaymentsSection stats={stats} />
          </div>
          <div className="xl:hidden">
            <Card padding="none" clip>
              <button
                type="button"
                onClick={() => setMobileRecentOpen(v => !v)}
                aria-expanded={mobileRecentOpen}
                className="flex items-center justify-between w-full min-h-[56px] px-4 py-3 text-start cursor-pointer hover:bg-[var(--surface-soft)] transition-colors"
              >
                <Row gap={12}>
                  <CreditCard size={20} className="text-[var(--brand-text)] shrink-0" aria-hidden="true" />
                  <span className="text-[17px] font-semibold text-[var(--ink)]">
                    {t('dashboard.recentPayments')} ({stats?.recentPayments.length ?? 0})
                  </span>
                </Row>
                <ChevronDown
                  size={20}
                  className={cn('text-[var(--ink-soft)] transition-transform', mobileRecentOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
              {mobileRecentOpen && (
                <div className="border-t border-[var(--line)]">
                  <RecentPaymentsList stats={stats} />
                </div>
              )}
            </Card>
          </div>
        </aside>
      </div>

      {collecting && (
        <CollectPaymentSheet
          open={!!collecting}
          onOpenChange={open => {
            if (!open) setCollecting(null)
          }}
          installment={collecting.installment}
          sale={collecting.sale}
          customerName={collecting.customerName}
          allInstallments={collectingAllInstallments}
          onSuccess={() => {
            setCollecting(null)
            qc.invalidateQueries({ queryKey: ['payments'] })
            qc.invalidateQueries({ queryKey: ['installments'] })
            qc.invalidateQueries({ queryKey: ['dashboard'] })
          }}
        />
      )}
    </Page>
  )
}

function MissingPapersSection({ stats }: { stats: Awaited<ReturnType<typeof dashboardRepo.getStats>> | undefined }) {
  const { t } = useTranslation()
  return (
    <Section title={t('dashboard.missingPapers')}>
      <Card padding="none" clip>
        <MissingPapersList stats={stats} />
      </Card>
    </Section>
  )
}

function MissingPapersList({ stats }: { stats: Awaited<ReturnType<typeof dashboardRepo.getStats>> | undefined }) {
  const { t } = useTranslation()
  const items = stats?.incompleteSales ?? []

  if (items.length === 0) {
    return (
      <p className="p-5 text-[15px] text-[var(--ink-soft)] text-center">
        {t('dashboard.noMissingPapers')}
      </p>
    )
  }

  return (
    <div className="divide-y divide-[var(--line)]">
      {items.map(ss => {
        const missing: string[] = []
        if (!ss.sale.hasStampPaper) missing.push(t('dashboard.missingStampPaper'))
        if (!ss.sale.hasCnicCopy) missing.push(t('dashboard.missingIdCopy'))
        if (!ss.customer.photoUrl) missing.push(t('dashboard.missingCustomerPhoto'))
        if (ss.machine.photoUrls.length === 0) missing.push(t('dashboard.missingMachinePhotos'))

        return (
          <div key={ss.sale.id} className="flex items-center gap-3 p-4">
            <Avatar name={ss.customer.name} src={ss.customer.photoUrl} size="48" />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold text-[var(--ink)] truncate" dir="auto">
                {ss.customer.name}
              </p>
              <p className="text-[14px] text-[var(--warn-text)] truncate">
                {t('dashboard.missingLabel', { items: missing.join(', ') })}
              </p>
            </div>
            <LinkButton
              to={`/app/customers/${ss.customer.id}`}
              variant="secondary"
              size="sm"
              leftIcon={<Wrench size={16} />}
            >
              {t('common.fix')}
            </LinkButton>
          </div>
        )
      })}
    </div>
  )
}

function RecentPaymentsSection({ stats }: { stats: Awaited<ReturnType<typeof dashboardRepo.getStats>> | undefined }) {
  const { t } = useTranslation()
  return (
    <Section
      title={t('dashboard.recentPayments')}
      action={
        <LinkButton
          to="/app/payments"
          variant="quiet"
          size="sm"
          rightIcon={<ArrowRight size={18} className="rtl:rotate-180" />}
        >
          {t('dashboard.seeAll')}
        </LinkButton>
      }
    >
      <Card padding="none" clip>
        <RecentPaymentsList stats={stats} />
      </Card>
    </Section>
  )
}

function RecentPaymentsList({ stats }: { stats: Awaited<ReturnType<typeof dashboardRepo.getStats>> | undefined }) {
  const { t, i18n } = useTranslation()
  const items = stats?.recentPayments ?? []

  if (items.length === 0) {
    return (
      <p className="p-5 text-[15px] text-[var(--ink-soft)] text-center">
        {t('dashboard.noRecentPayments')}
      </p>
    )
  }

  return (
    <div className="divide-y divide-[var(--line)]">
      {items.map(p => (
        <div key={p.id} className="flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand-tint)] text-[var(--brand-text)]">
            <CreditCard size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold text-[var(--ink)] truncate" dir="auto">
              {p.customerName}
            </p>
            <p className="text-[14px] text-[var(--ink-soft)] truncate">
              {p.machineName} · {t('common.recordedBy', { name: p.adminName })}
            </p>
          </div>
          <div className="text-end shrink-0">
            <Money amount={p.amount} size="sm" className="text-[var(--brand-text)]" />
            <p className="text-[14px] text-[var(--ink-soft)]">
              {formatDateShort(p.date, i18n.language)}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

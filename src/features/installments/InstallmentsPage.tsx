import { useState, useMemo, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle, Clock, Calendar, CheckCircle2, List, MessageSquare, Wallet, Plus,
} from 'lucide-react'
import {
  installmentRepo, paymentRepo, saleRepo, customerRepo, machineRepo, settingsRepo,
} from '@/data/repositories/mock'
import {
  Page, PageHeader, Stack, SegmentedControl, StatusChip, DataRow,
  Button, AnchorButton, LinkButton,
} from '@/design/layout'
import { Avatar, Skeleton, EmptyState } from '@/design/primitives'
import { deriveInstallmentStatuses } from '@/lib/installments'
import { buildReminderWhatsAppUrl } from '@/lib/whatsapp'
import { formatDateMedium } from '@/lib/dates'
import { useSearch } from '@/app/SearchContext'
import { CollectPaymentSheet } from './CollectPaymentSheet'
import type { InstallmentWithStatus, Sale } from '@/data/types'

type Tab = 'late' | 'due-soon' | 'upcoming' | 'paid' | 'all'

export function InstallmentsPage() {
  const { t, i18n } = useTranslation()
  const { query } = useSearch()
  const [searchParams, setSearchParams] = useSearchParams()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('late')
  const [collecting, setCollecting] = useState<{
    installment: InstallmentWithStatus
    sale: Sale
    customerName: string
    allInstallments: InstallmentWithStatus[]
  } | null>(null)

  const { data: installments = [], isLoading } = useQuery({
    queryKey: ['installments'],
    queryFn: () => installmentRepo.listAll(),
  })
  const { data: payments = [] } = useQuery({ queryKey: ['payments'], queryFn: () => paymentRepo.listAll() })
  const { data: sales = [] } = useQuery({ queryKey: ['sales'], queryFn: () => saleRepo.list() })
  const { data: customers = [] } = useQuery({ queryKey: ['customers'], queryFn: () => customerRepo.list() })
  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: () => machineRepo.list() })
  const { data: settings } = useQuery({ queryKey: ['settings'], queryFn: () => settingsRepo.get() })

  const today = new Date()
  const twoDaysFromNow = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000)
  const shopName = settings?.shopName ?? 'HeavyMach Dealers'

  const allWithStatus = useMemo(() => {
    return sales.flatMap(sale => {
      const inst = installments.filter(i => i.saleId === sale.id)
      const pays = payments.filter(p => p.saleId === sale.id)
      const statuses = deriveInstallmentStatuses(inst, pays, today)
      const totalInst = statuses.length
      return statuses.map(i => ({ ...i, sale, allInSale: statuses, totalInst }))
    })
  }, [sales, installments, payments])

  // Open collect sheet if navigated via ?collect=...&sale=...
  useEffect(() => {
    const collectId = searchParams.get('collect')
    if (collectId && allWithStatus.length > 0 && !collecting) {
      const match = allWithStatus.find(i => i.id === collectId)
      const cust = match ? customers.find(c => c.id === match.sale.customerId) : null
      if (match && cust) {
        setCollecting({
          installment: match,
          sale: match.sale,
          customerName: cust.name,
          allInstallments: match.allInSale,
        })
        setSearchParams({}, { replace: true })
      }
    }
  }, [searchParams, allWithStatus, customers, collecting, setSearchParams])

  const counts = useMemo(() => {
    let late = 0
    let dueSoon = 0
    let upcoming = 0
    let paid = 0
    for (const item of allWithStatus) {
      const d = new Date(item.dueDate)
      if (item.status === 'overdue') late++
      else if (item.status === 'paid') paid++
      else if (d <= twoDaysFromNow && d >= new Date(today.setHours(0, 0, 0, 0))) dueSoon++
      else upcoming++
    }
    return { late, dueSoon, upcoming, paid, all: allWithStatus.length }
  }, [allWithStatus])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    return allWithStatus.filter(item => {
      const customer = customers.find(c => c.id === item.sale.customerId)
      const machine = machines.find(m => m.id === item.sale.machineId)
      if (!customer || !machine) return false

      const matchesSearch =
        !q ||
        customer.name.toLowerCase().includes(q) ||
        `${machine.brand} ${machine.model}`.toLowerCase().includes(q)
      if (!matchesSearch) return false

      const d = new Date(item.dueDate)
      if (tab === 'late') return item.status === 'overdue'
      if (tab === 'due-soon') return item.status === 'due' && d <= twoDaysFromNow && d >= todayStart
      if (tab === 'upcoming') return item.status === 'due' && d > twoDaysFromNow
      if (tab === 'paid') return item.status === 'paid'
      return true
    })
  }, [allWithStatus, customers, machines, query, tab])

  return (
    <Page bottomPad="app-fab">
      <PageHeader
        title={t('installments.title')}
        subtitle={t('installments.subtitle')}
      />

      <SegmentedControl
        value={tab}
        onChange={setTab}
        tone="brand"
        ariaLabel={t('installments.title')}
        options={[
          { value: 'late', label: t('installments.tabs.late'), count: counts.late, icon: <AlertCircle size={18} /> },
          { value: 'due-soon', label: t('installments.tabs.dueSoon'), count: counts.dueSoon, icon: <Clock size={18} /> },
          { value: 'upcoming', label: t('installments.tabs.upcoming'), count: counts.upcoming, icon: <Calendar size={18} /> },
          { value: 'paid', label: t('installments.tabs.paid'), count: counts.paid, icon: <CheckCircle2 size={18} /> },
          { value: 'all', label: t('installments.tabs.all'), count: counts.all, icon: <List size={18} /> },
        ]}
      />

      {isLoading ? (
        <Stack gap={12}>
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24 rounded-[20px]" />
          ))}
        </Stack>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Calendar size={28} />}
          title={t('installments.empty')}
          description={t('installments.emptyDesc')}
          action={
            <LinkButton to="/app/sales/new" variant="primary" size="lg" leftIcon={<Plus size={20} />}>
              {t('app.nav.newSale')}
            </LinkButton>
          }
        />
      ) : (
        <div className="@container">
          <div className="space-y-3 @[800px]:space-y-0 @[800px]:rounded-[20px] @[800px]:border @[800px]:border-[var(--line)] @[800px]:bg-[var(--surface)] @[800px]:overflow-hidden @[800px]:[box-shadow:var(--shadow-card)]">
          {filtered.slice(0, 40).map(item => {
            const customer = customers.find(c => c.id === item.sale.customerId)
            const machine = machines.find(m => m.id === item.sale.machineId)
            if (!customer || !machine) return null

            const waUrl = buildReminderWhatsAppUrl(customer, item, shopName, i18n.language)

            return (
              <DataRow
                key={item.id}
                avatar={<Avatar name={customer.name} src={customer.photoUrl} size="48" />}
                title={customer.name}
                subtitle={`${machine.brand} ${machine.model} · ${t('common.installmentOf', {
                  num: item.installmentNumber,
                  total: item.totalInst,
                })}`}
                status={
                  item.status === 'paid' ? (
                    <StatusChip variant="paid" label={t('status.paid')} />
                  ) : item.status === 'overdue' ? (
                    <StatusChip variant="late" label={t('common.daysLate', { count: item.daysLate })} />
                  ) : (
                    <StatusChip variant="dueSoon" label={t('status.dueSoon')} />
                  )
                }
                amount={item.status === 'paid' ? item.amountDue : item.remainingAmount}
                amountLabel={formatDateMedium(item.dueDate, i18n.language)}
                actions={
                  item.status !== 'paid' ? (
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
                          setCollecting({
                            installment: item,
                            sale: item.sale,
                            customerName: customer.name,
                            allInstallments: item.allInSale,
                          })
                        }
                      >
                        {t('actions.receivePayment')}
                      </Button>
                    </>
                  ) : undefined
                }
              />
            )
          })}
          </div>
        </div>
      )}

      {collecting && (
        <CollectPaymentSheet
          open={!!collecting}
          onOpenChange={open => {
            if (!open) setCollecting(null)
          }}
          installment={collecting.installment}
          sale={collecting.sale}
          customerName={collecting.customerName}
          allInstallments={collecting.allInstallments}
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

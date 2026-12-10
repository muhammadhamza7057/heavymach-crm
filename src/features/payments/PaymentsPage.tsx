import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { CreditCard, Plus } from 'lucide-react'
import { paymentRepo, saleRepo, customerRepo, machineRepo, adminRepo } from '@/data/repositories/mock'
import { Page, PageHeader, Section, Card, Stack, Row, Money, LinkButton } from '@/design/layout'
import { EmptyState } from '@/design/primitives'
import { formatDateWeekday } from '@/lib/dates'
import { format } from 'date-fns'

export function PaymentsPage() {
  const { t, i18n } = useTranslation()

  const { data: payments = [] } = useQuery({ queryKey: ['payments'], queryFn: () => paymentRepo.listAll() })
  const { data: sales = [] } = useQuery({ queryKey: ['sales'], queryFn: () => saleRepo.list() })
  const { data: customers = [] } = useQuery({ queryKey: ['customers'], queryFn: () => customerRepo.list() })
  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: () => machineRepo.list() })
  const { data: admins = [] } = useQuery({ queryKey: ['admins'], queryFn: () => adminRepo.list() })

  const enriched = payments
    .filter(p => !p.isReversed && !p.reversedPaymentId)
    .map(p => {
      const sale = sales.find(s => s.id === p.saleId)
      const customer = sale ? customers.find(c => c.id === sale.customerId) : null
      const machine = sale ? machines.find(m => m.id === sale.machineId) : null
      const admin = admins.find(a => a.id === p.recordedBy)
      return {
        ...p,
        customerName: customer?.name ?? '—',
        machineName: machine ? `${machine.brand} ${machine.model}` : '—',
        adminName: admin?.name ?? '—',
      }
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const grouped = enriched.reduce<Record<string, typeof enriched>>((acc, p) => {
    const key = format(new Date(p.date), 'yyyy-MM-dd')
    if (!acc[key]) acc[key] = []
    acc[key].push(p)
    return acc
  }, {})

  return (
    <Page bottomPad="app-fab">
      <PageHeader title={t('payments.title')} subtitle={t('payments.subtitle')} />

      {Object.entries(grouped).length === 0 ? (
        <EmptyState
          icon={<CreditCard size={28} />}
          title={t('payments.emptyTitle')}
          description={t('payments.emptyDesc')}
          action={
            <LinkButton to="/app/installments" variant="primary" size="lg" leftIcon={<Plus size={20} />}>
              {t('app.nav.installments')}
            </LinkButton>
          }
        />
      ) : (
        <Stack gap={24}>
          {Object.entries(grouped).map(([date, dayPayments]) => {
            const dayTotal = dayPayments.reduce((s, p) => s + p.amount, 0)
            return (
              <Section
                key={date}
                title={formatDateWeekday(date, i18n.language)}
                action={
                  <Money amount={dayTotal} size="md" className="text-[var(--brand-text)]" />
                }
              >
                <Card padding="none" clip>
                  <div className="divide-y divide-[var(--line)]">
                    {dayPayments.map(p => (
                      <div key={p.id} className="flex items-center justify-between gap-3 px-4 lg:px-6 py-4">
                        <Row gap={12} className="min-w-0 flex-1">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand-tint)] text-[var(--brand-text)]">
                            <CreditCard size={20} aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[17px] font-semibold text-[var(--ink)] truncate" dir="auto">
                              {p.customerName}
                            </p>
                            <p className="text-[14px] text-[var(--ink-soft)] truncate">
                              {p.machineName} · {t(`collectPayment.methods.${p.method}`)} ·{' '}
                              {t('common.recordedBy', { name: p.adminName })}
                            </p>
                          </div>
                        </Row>
                        <Money
                          amount={p.amount}
                          size="row"
                          className="text-[var(--brand-text)] shrink-0"
                        />
                      </div>
                    ))}
                  </div>
                </Card>
              </Section>
            )
          })}
        </Stack>
      )}
    </Page>
  )
}

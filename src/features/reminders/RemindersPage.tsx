import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { RefreshCw, Bell, LayoutDashboard } from 'lucide-react'
import { reminderLogRepo, customerRepo } from '@/data/repositories/mock'
import {
  Page, PageHeader, Card, StatusChip, Button, LinkButton, Row, type ChipVariant,
} from '@/design/layout'
import { Avatar, EmptyState } from '@/design/primitives'
import { formatDateTime } from '@/lib/dates'
import type { ReminderStatus } from '@/data/types'

function statusVariant(status: ReminderStatus): ChipVariant {
  if (status === 'delivered') return 'paid'
  if (status === 'failed') return 'late'
  if (status === 'sent') return 'accent'
  return 'dueSoon'
}

export function RemindersPage() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()

  const { data: logs = [] } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => reminderLogRepo.list(),
  })
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customerRepo.list(),
  })

  const retryMutation = useMutation({
    mutationFn: (id: string) => reminderLogRepo.retry(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  })

  return (
    <Page bottomPad="app-fab">
      <PageHeader title={t('reminders.title')} subtitle={t('reminders.subtitle')} />

      {logs.length === 0 ? (
        <EmptyState
          icon={<Bell size={28} />}
          title={t('reminders.emptyTitle')}
          description={t('reminders.emptyDesc')}
          action={
            <LinkButton to="/app/dashboard" variant="primary" size="lg" leftIcon={<LayoutDashboard size={20} />}>
              {t('app.nav.dashboard')}
            </LinkButton>
          }
        />
      ) : (
        <Card padding="none" clip>
          <div className="divide-y divide-[var(--line)]">
            {logs.map(log => {
              const customer = customers.find(c => c.id === log.customerId)
              const customerName = customer?.name ?? '—'

              return (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 lg:px-6 py-4"
                >
                  <Row gap={12} className="min-w-0 flex-1">
                    <Avatar name={customerName} src={customer?.photoUrl} size="48" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-[17px] font-semibold text-[var(--ink)] truncate" dir="auto">
                          {customerName}
                        </p>
                        <StatusChip
                          variant={statusVariant(log.status)}
                          label={t(`status.${log.status}`)}
                        />
                      </div>
                      <p className="text-[14px] text-[var(--ink-soft)]">
                        {formatDateTime(log.scheduledAt, i18n.language)}
                        {log.errorText ? ` · ${log.errorText}` : ''}
                      </p>
                    </div>
                  </Row>

                  {log.status === 'failed' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<RefreshCw size={18} />}
                      onClick={() => retryMutation.mutate(log.id)}
                      loading={retryMutation.isPending}
                    >
                      {t('common.retry')}
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </Page>
  )
}

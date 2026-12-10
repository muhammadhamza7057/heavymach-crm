import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Wrench } from 'lucide-react'
import { machineRepo } from '@/data/repositories/mock'
import { Page, PageHeader, Card, StatusChip, Money, LinkButton } from '@/design/layout'
import { Skeleton, EmptyState } from '@/design/primitives'

export function MachineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { t } = useTranslation()
  const { data: machine, isLoading } = useQuery({
    queryKey: ['machine', id],
    queryFn: () => machineRepo.get(id!),
    enabled: !!id,
  })

  if (isLoading) {
    return (
      <Page bottomPad="app">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-72 rounded-[20px]" />
      </Page>
    )
  }

  if (!machine) {
    return (
      <Page bottomPad="app">
        <EmptyState
          icon={<Wrench size={28} />}
          title={t('machines.notFound')}
          action={
            <LinkButton to="/app/machines" variant="primary">
              {t('common.back')}
            </LinkButton>
          }
        />
      </Page>
    )
  }

  return (
    <Page maxWidth="narrow" bottomPad="app">
      <PageHeader
        title={`${machine.brand} ${machine.model}`}
        subtitle={`${machine.year} · ${t(`machines.categories.${machine.category}`)}`}
        backTo="/app/machines"
        backLabel={t('common.back')}
      />

      <Card className="space-y-6">
        <div className="h-64 bg-[var(--surface-soft)] rounded-[16px] border border-[var(--line)] flex items-center justify-center overflow-hidden">
          {machine.photoUrls.length > 0 ? (
            <img src={machine.photoUrls[0]} alt="" className="h-full w-full object-cover" />
          ) : (
            <Wrench size={48} className="text-[var(--ink-soft)]" aria-hidden="true" />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[15px]">
          <div>
            <p className="text-[14px] text-[var(--ink-soft)]">{t('machines.fields.brand')}</p>
            <p className="text-[17px] font-semibold text-[var(--ink)]">{machine.brand}</p>
          </div>
          <div>
            <p className="text-[14px] text-[var(--ink-soft)]">{t('machines.fields.model')}</p>
            <p className="text-[17px] font-semibold text-[var(--ink)]">{machine.model}</p>
          </div>
          <div>
            <p className="text-[14px] text-[var(--ink-soft)]">{t('machines.fields.year')}</p>
            <p className="text-[17px] font-semibold text-[var(--ink)] tabular-nums">{machine.year}</p>
          </div>
          <div>
            <p className="text-[14px] text-[var(--ink-soft)]">{t('machines.fields.price')}</p>
            <Money amount={machine.priceRs} size="lg" align="start" className="text-[var(--ink)]" />
          </div>
          <div>
            <p className="text-[14px] text-[var(--ink-soft)]">{t('machines.fields.chassis')}</p>
            <p className="font-mono text-[15px] font-semibold text-[var(--ink)] break-all">
              {machine.chassisNumber}
            </p>
          </div>
          <div>
            <p className="text-[14px] text-[var(--ink-soft)]">{t('machines.fields.engine')}</p>
            <p className="font-mono text-[15px] font-semibold text-[var(--ink)] break-all">
              {machine.engineNumber}
            </p>
          </div>
          {machine.details && (
            <div className="sm:col-span-2">
              <p className="text-[14px] text-[var(--ink-soft)]">{t('machines.fields.details')}</p>
              <p className="text-[16px] text-[var(--ink)] mt-0.5">{machine.details}</p>
            </div>
          )}
          <div>
            <p className="text-[14px] text-[var(--ink-soft)] mb-1.5">{t('customers.colStatus')}</p>
            <StatusChip
              variant={
                machine.status === 'available'
                  ? 'paid'
                  : machine.status === 'on-installment'
                  ? 'accent'
                  : 'neutral'
              }
              label={
                machine.status === 'available'
                  ? t('status.available')
                  : machine.status === 'on-installment'
                  ? t('status.onInstallment')
                  : t('status.sold')
              }
            />
          </div>
        </div>
      </Card>
    </Page>
  )
}

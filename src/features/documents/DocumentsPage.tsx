import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FileText, EyeOff, ArrowRight, Users } from 'lucide-react'
import { documentRepo, customerRepo } from '@/data/repositories/mock'
import { Page, PageHeader, Card, LinkButton } from '@/design/layout'
import { EmptyState } from '@/design/primitives'
import { formatDateMedium } from '@/lib/dates'

export function DocumentsPage() {
  const { t, i18n } = useTranslation()

  const { data: documents = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: () => documentRepo.listAll(),
  })
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customerRepo.list(),
  })

  const enriched = documents.map(d => ({
    ...d,
    customerName: customers.find(c => c.id === d.customerId)?.name ?? '—',
  }))

  return (
    <Page bottomPad="app-fab">
      <PageHeader
        title={t('documents.title')}
        subtitle={t('documents.subtitle', { count: documents.length })}
      />

      {enriched.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} />}
          title={t('documents.emptyTitle')}
          description={t('documents.emptyDesc')}
          action={
            <LinkButton to="/app/customers" variant="primary" size="lg" leftIcon={<Users size={20} />}>
              {t('app.nav.customers')}
            </LinkButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {enriched.map(doc => (
            <Card key={doc.id} padding="compact" className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="h-32 bg-[var(--surface-soft)] rounded-[14px] border border-[var(--line)] flex items-center justify-center overflow-hidden">
                  {doc.type === 'cnic-copy' ? (
                    <div className="flex flex-col items-center gap-1.5 text-[var(--ink-soft)]">
                      <EyeOff size={28} aria-hidden="true" />
                      <span className="text-[14px] font-medium">{t('customers.detail.idHidden')}</span>
                    </div>
                  ) : doc.fileUrl ? (
                    <img src={doc.fileUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <FileText size={32} className="text-[var(--ink-soft)]" aria-hidden="true" />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="text-[16px] font-semibold text-[var(--ink)] truncate">{doc.fileName}</p>
                  <p className="text-[14px] text-[var(--ink-soft)] truncate" dir="auto">
                    {doc.customerName}
                  </p>
                  <p className="text-[14px] text-[var(--ink-soft)]">
                    {t(`documents.types.${doc.type}`)}
                    {doc.paperNumber ? ` · ${doc.paperNumber}` : ''}
                  </p>
                  <p className="text-[14px] text-[var(--ink-soft)]">
                    {formatDateMedium(doc.uploadedAt, i18n.language)}
                  </p>
                </div>
              </div>

              <LinkButton
                to={`/app/customers/${doc.customerId}`}
                variant="secondary"
                size="sm"
                className="w-full"
                rightIcon={<ArrowRight size={18} className="rtl:rotate-180" />}
              >
                {t('common.view')}
              </LinkButton>
            </Card>
          ))}
        </div>
      )}
    </Page>
  )
}

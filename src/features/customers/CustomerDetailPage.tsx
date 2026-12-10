import { useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Phone, MessageSquare, Eye, EyeOff, FileText, Mic, Play, Pause,
  Wallet, MicOff, Plus, Check, Square, Trash2, Upload, Wrench,
  LayoutGrid, CalendarCheck,
} from 'lucide-react'
import { useState, useRef } from 'react'
import {
  customerRepo, saleRepo, installmentRepo, paymentRepo,
  documentRepo, voiceNoteRepo, machineRepo, auditRepo,
} from '@/data/repositories/mock'
import {
  Page, PageHeader, Card, Stack, Row, Button, LinkButton, AnchorButton,
  StatusChip, Money,
} from '@/design/layout'
import {
  Avatar, Skeleton, Tabs, TabsList, TabsTrigger, TabsContent,
  EmptyState, ResponsiveModal, Input, Select, showToast,
} from '@/design/primitives'
import { deriveInstallmentStatuses, getSaleTotals } from '@/lib/installments'
import { formatMoney } from '@/lib/money'
import { formatDateShort, formatDateMedium, formatMonthYear } from '@/lib/dates'
import { maskCnic } from '@/lib/search'
import { formatDuration, getPreferredAudioMimeType } from '@/lib/media'
import { cn } from '@/design/utils'
import { useAuth } from '../auth/AuthContext'
import { CollectPaymentSheet } from '@/features/installments/CollectPaymentSheet'
import type { DocumentType, InstallmentWithStatus, Sale } from '@/data/types'

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { t, i18n } = useTranslation()
  const { admin } = useAuth()
  const qc = useQueryClient()

  const [cnicRevealed, setCnicRevealed] = useState(false)
  const [docModalOpen, setDocModalOpen] = useState(false)
  const [docType, setDocType] = useState<DocumentType>('stamp-paper')
  const [docPaperNum, setDocPaperNum] = useState('')
  const [docFileName, setDocFileName] = useState('')
  const [docFileUrl, setDocFileUrl] = useState('')
  const [collectingInstallment, setCollectingInstallment] = useState<{
    installment: InstallmentWithStatus
    sale: Sale
  } | null>(null)

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customerRepo.get(id!),
    enabled: !!id,
  })
  const { data: sales = [] } = useQuery({ queryKey: ['sales'], queryFn: () => saleRepo.list() })
  const { data: installments = [] } = useQuery({ queryKey: ['installments'], queryFn: () => installmentRepo.listAll() })
  const { data: payments = [] } = useQuery({ queryKey: ['payments'], queryFn: () => paymentRepo.listAll() })
  const { data: documents = [] } = useQuery({ queryKey: ['documents'], queryFn: () => documentRepo.listAll() })
  const { data: voiceNotes = [] } = useQuery({
    queryKey: ['voiceNotes', id],
    queryFn: () => voiceNoteRepo.listByCustomer(id!),
    enabled: !!id,
  })
  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: () => machineRepo.list() })

  const customerSales = sales.filter(s => s.customerId === id)
  const customerDocs = documents.filter(d => d.customerId === id)

  const saleSummaries = customerSales.map(sale => {
    const inst = installments.filter(i => i.saleId === sale.id)
    const pays = payments.filter(p => p.saleId === sale.id)
    const statuses = deriveInstallmentStatuses(inst, pays)
    const { totalPaid, totalRemaining } = getSaleTotals(sale, statuses)
    const machine = machines.find(m => m.id === sale.machineId)
    const nextDue = statuses.find(i => i.status !== 'paid')
    return { sale, statuses, totalPaid, totalRemaining, machine, nextDue }
  })

  const totalPending = saleSummaries.reduce((s, ss) => s + ss.totalRemaining, 0)
  const totalPaid = saleSummaries.reduce((s, ss) => s + ss.totalPaid, 0)
  const totalValue = customerSales.reduce((s, sale) => s + sale.totalPriceRs, 0)
  const nextDue = saleSummaries
    .flatMap(ss => ss.statuses.filter(i => i.status !== 'paid'))
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0]

  const docMutation = useMutation({
    mutationFn: async () => {
      if (!customer) return
      return documentRepo.create({
        customerId: customer.id,
        saleId: customerSales[0]?.id,
        type: docType,
        fileName: docFileName || `${docType}-${Date.now()}.jpg`,
        fileUrl: docFileUrl,
        paperNumber: docPaperNum || undefined,
        uploadedAt: new Date(),
        uploadedBy: admin!.id,
      })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['documents'] })
      setDocModalOpen(false)
      setDocPaperNum('')
      setDocFileName('')
      setDocFileUrl('')
      showToast(t('customers.detail.docSaved'), 'success')
    },
  })

  async function handleRevealCnic() {
    if (!cnicRevealed) {
      setCnicRevealed(true)
      auditRepo.log({
        adminId: admin!.id,
        adminName: admin!.name,
        action: 'CNIC_REVEALED',
        entityType: 'customer',
        entityId: id!,
        details: `Admin revealed CNIC for ${customer?.name}`,
        timestamp: new Date(),
      })
    } else {
      setCnicRevealed(false)
    }
  }

  if (isLoading) {
    return (
      <Page bottomPad="app">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-48 rounded-[20px]" />
        <Skeleton className="h-64 rounded-[20px]" />
      </Page>
    )
  }

  if (!customer) {
    return (
      <Page bottomPad="app">
        <EmptyState
          icon={<FileText size={28} />}
          title={t('customers.detail.notFound')}
          action={
            <LinkButton to="/app/customers" variant="primary">
              {t('customers.detail.backToList')}
            </LinkButton>
          }
        />
      </Page>
    )
  }

  const hasOverdue = saleSummaries.some(ss => ss.statuses.some(i => i.status === 'overdue'))
  const whatsappUrl = `https://wa.me/${customer.phone.replace(/[^0-9]/g, '')}`

  return (
    <Page bottomPad="app">
      <PageHeader
        title={t('customers.detail.title')}
        backTo="/app/customers"
        backLabel={t('common.back')}
      />

      {/* Profile Header Card */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <Avatar name={customer.name} src={customer.photoUrl} size="xl" />
          <div className="flex-1 min-w-0 space-y-3">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-[22px] lg:text-[24px] font-bold text-[var(--ink)]" dir="auto">
                  {customer.name}
                </h2>
                {hasOverdue ? (
                  <StatusChip variant="late" label={t('status.late')} />
                ) : (
                  <StatusChip variant="paid" label={t('status.paidUp')} />
                )}
              </div>
              {customer.nameUrdu && customer.nameUrdu !== customer.name && (
                <p className="text-[17px] text-[var(--ink-soft)] mt-0.5" dir="rtl">
                  {customer.nameUrdu}
                </p>
              )}
            </div>

            <Row gap={12} wrap>
              <AnchorButton
                href={`tel:${customer.phone.replace(/\s+/g, '')}`}
                variant="secondary"
                size="sm"
                leftIcon={<Phone size={18} />}
              >
                <span dir="ltr">{customer.phone}</span>
              </AnchorButton>
              <AnchorButton
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                size="sm"
                leftIcon={<MessageSquare size={18} />}
              >
                {t('actions.whatsapp')}
              </AnchorButton>
            </Row>

            <Row gap={12} wrap>
              <span className="text-[15px] font-mono text-[var(--ink-soft)]" dir="ltr">
                {cnicRevealed ? customer.cnic : maskCnic(customer.cnic)}
              </span>
              <Button
                variant="quiet"
                size="sm"
                leftIcon={cnicRevealed ? <EyeOff size={18} /> : <Eye size={18} />}
                onClick={handleRevealCnic}
              >
                {cnicRevealed ? t('common.hide') : t('common.show')}
              </Button>
            </Row>

            <p className="text-[15px] text-[var(--ink-soft)]">
              {customer.address}, {customer.city}
            </p>
          </div>
        </div>

        {/* Summary Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[var(--line)]">
          <div className="rounded-[16px] bg-[var(--surface-soft)] p-4">
            <p className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.totalValue')}</p>
            <div className="mt-1">
              <Money amount={totalValue} size="md" align="start" className="text-[var(--ink)]" />
            </div>
          </div>
          <div className="rounded-[16px] bg-[var(--surface-soft)] p-4">
            <p className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.totalPaid')}</p>
            <div className="mt-1">
              <Money amount={totalPaid} size="md" align="start" className="text-[var(--brand-text)]" />
            </div>
          </div>
          <div className="rounded-[16px] bg-[var(--surface-soft)] p-4">
            <p className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.remaining')}</p>
            <div className="mt-1">
              <Money amount={totalPending} size="md" align="start" className="text-[var(--ink)]" />
            </div>
          </div>
          <div className="rounded-[16px] bg-[var(--surface-soft)] p-4">
            <p className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.nextDue')}</p>
            <p className="text-[17px] font-bold text-[var(--ink)] mt-1 tabular-nums">
              {nextDue ? formatDateShort(nextDue.dueDate, i18n.language) : '—'}
            </p>
            {nextDue && (
              <div className="mt-0.5">
                <Money amount={nextDue.remainingAmount} size="sm" align="start" className="text-[var(--ink-soft)]" />
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">
            <LayoutGrid size={18} aria-hidden="true" />
            <span>{t('customers.detail.tabOverview')}</span>
          </TabsTrigger>
          <TabsTrigger value="machines">
            <Wrench size={18} aria-hidden="true" />
            <span>{t('customers.detail.tabMachines')}</span>
          </TabsTrigger>
          <TabsTrigger value="installments">
            <CalendarCheck size={18} aria-hidden="true" />
            <span>{t('customers.detail.tabInstallments')}</span>
          </TabsTrigger>
          <TabsTrigger value="documents">
            <FileText size={18} aria-hidden="true" />
            <span>{t('customers.detail.tabDocuments')}</span>
          </TabsTrigger>
          <TabsTrigger value="voice">
            <Mic size={18} aria-hidden="true" />
            <span>{t('customers.detail.tabVoice')}</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="space-y-4">
          {saleSummaries.length === 0 ? (
            <EmptyState
              icon={<Wallet size={28} />}
              title={t('customers.detail.noSalesTitle')}
              description={t('customers.detail.noSalesDesc')}
              action={
                <LinkButton
                  to={`/app/sales/new?customer=${id}`}
                  variant="primary"
                  size="lg"
                  leftIcon={<Plus size={20} />}
                >
                  {t('app.nav.newSale')}
                </LinkButton>
              }
            />
          ) : (
            saleSummaries.map(ss => (
              <Card key={ss.sale.id} className="space-y-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="text-[18px] font-bold text-[var(--ink)]">
                      {ss.machine ? `${ss.machine.brand} ${ss.machine.model}` : '—'}
                    </h3>
                    <p className="text-[14px] text-[var(--ink-soft)]">
                      {t('common.monthCount', { count: ss.sale.numberOfMonths })} ·{' '}
                      {t('customers.detail.started', {
                        date: formatMonthYear(ss.sale.startDate, i18n.language),
                      })}
                    </p>
                  </div>
                  <StatusChip
                    variant={
                      ss.sale.status === 'completed'
                        ? 'paid'
                        : ss.statuses.some(i => i.status === 'overdue')
                        ? 'late'
                        : 'accent'
                    }
                    label={
                      ss.sale.status === 'completed'
                        ? t('status.completed')
                        : ss.statuses.some(i => i.status === 'overdue')
                        ? t('status.late')
                        : t('status.active')
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[var(--line)]">
                  <div>
                    <p className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.totalPaid')}</p>
                    <Money amount={ss.totalPaid} size="md" align="start" className="text-[var(--brand-text)]" />
                  </div>
                  <div>
                    <p className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.remaining')}</p>
                    <Money amount={ss.totalRemaining} size="md" align="start" className="text-[var(--ink)]" />
                  </div>
                </div>

                {ss.nextDue && ss.nextDue.status !== 'paid' && (
                  <div className="flex items-center justify-between gap-3 flex-wrap pt-4 border-t border-[var(--line)]">
                    <div>
                      <p className="text-[14px] text-[var(--ink-soft)]">
                        {t('common.installmentNum', { num: ss.nextDue.installmentNumber })} ·{' '}
                        {formatDateMedium(ss.nextDue.dueDate, i18n.language)}
                      </p>
                      <Money amount={ss.nextDue.remainingAmount} size="lg" align="start" className="text-[var(--ink)]" />
                    </div>
                    <Button
                      variant="primary"
                      size="md"
                      leftIcon={<Wallet size={18} />}
                      onClick={() =>
                        setCollectingInstallment({ installment: ss.nextDue!, sale: ss.sale })
                      }
                    >
                      {t('actions.receivePayment')}
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </TabsContent>

        {/* Machines */}
        <TabsContent value="machines" className="space-y-4">
          {saleSummaries.length === 0 ? (
            <EmptyState
              icon={<Wrench size={28} />}
              title={t('customers.detail.noMachinesTitle')}
              description={t('customers.detail.noMachinesDesc')}
              action={
                <LinkButton to={`/app/sales/new?customer=${id}`} variant="primary" leftIcon={<Plus size={20} />}>
                  {t('app.nav.newSale')}
                </LinkButton>
              }
            />
          ) : (
            saleSummaries.map(
              ss =>
                ss.machine && (
                  <Card key={ss.sale.id}>
                    <div className="flex flex-col sm:flex-row gap-4 items-start">
                      <div className="h-24 w-full sm:w-32 bg-[var(--surface-soft)] rounded-[14px] flex items-center justify-center shrink-0 overflow-hidden border border-[var(--line)]">
                        {ss.machine.photoUrls.length > 0 ? (
                          <img src={ss.machine.photoUrls[0]} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Wrench size={28} className="text-[var(--ink-soft)]" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <h3 className="text-[18px] font-bold text-[var(--ink)]">
                          {ss.machine.brand} {ss.machine.model}
                        </h3>
                        <p className="text-[14px] text-[var(--ink-soft)]">
                          {ss.machine.year} · {t(`machines.categories.${ss.machine.category}`)}
                        </p>
                        <p className="text-[14px] font-mono text-[var(--ink-soft)]">
                          {ss.machine.chassisNumber}
                        </p>
                        <div className="pt-1">
                          <Money amount={ss.machine.priceRs} size="md" align="start" className="text-[var(--ink)]" />
                        </div>
                      </div>
                    </div>
                  </Card>
                )
            )
          )}
        </TabsContent>

        {/* Installments */}
        <TabsContent value="installments" className="space-y-6">
          {saleSummaries.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck size={28} />}
              title={t('installments.empty')}
              description={t('installments.emptyDesc')}
              action={
                <LinkButton to={`/app/sales/new?customer=${id}`} variant="primary" leftIcon={<Plus size={20} />}>
                  {t('app.nav.newSale')}
                </LinkButton>
              }
            />
          ) : (
            saleSummaries.map(ss => (
              <div key={ss.sale.id} className="space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h3 className="text-[18px] font-bold text-[var(--ink)]">
                    {ss.machine ? `${ss.machine.brand} ${ss.machine.model}` : '—'}
                  </h3>
                  <Row gap={16}>
                    <span className="text-[14px] text-[var(--ink-soft)]">
                      {t('customers.detail.totalPaid')}:{' '}
                      <strong className="text-[var(--brand-text)] tabular-nums">{formatMoney(ss.totalPaid)}</strong>
                    </span>
                    <span className="text-[14px] text-[var(--ink-soft)]">
                      {t('customers.detail.remaining')}:{' '}
                      <strong className="text-[var(--ink)] tabular-nums">{formatMoney(ss.totalRemaining)}</strong>
                    </span>
                  </Row>
                </div>

                <Card padding="none" clip>
                  <div className="divide-y divide-[var(--line)]">
                    {ss.statuses.map(inst => (
                      <div key={inst.id} className="flex items-center justify-between gap-3 flex-wrap px-4 lg:px-6 py-4">
                        <Row gap={12} className="min-w-0 flex-1">
                          <div
                            className={cn(
                              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold tabular-nums',
                              inst.status === 'paid'
                                ? 'bg-[var(--brand-tint)] text-[var(--brand-text)]'
                                : inst.status === 'overdue'
                                ? 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
                                : 'bg-[var(--surface-soft)] text-[var(--ink)]'
                            )}
                          >
                            {inst.installmentNumber}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <StatusChip
                              variant={
                                inst.status === 'paid'
                                  ? 'paid'
                                  : inst.status === 'overdue'
                                  ? 'late'
                                  : 'due'
                              }
                              label={
                                inst.status === 'paid'
                                  ? t('status.paid')
                                  : inst.status === 'overdue'
                                  ? t('common.daysLate', { count: inst.daysLate })
                                  : formatDateMedium(inst.dueDate, i18n.language)
                              }
                            />
                            {inst.status !== 'paid' && inst.remainingAmount < inst.amountDue && (
                              <p className="text-[14px] text-[var(--ink-soft)]">
                                {t('customers.detail.partialPaid', { amount: formatMoney(inst.paidAmount) })}
                              </p>
                            )}
                          </div>
                        </Row>

                        <Row gap={12}>
                          <div className="text-end">
                            <Money amount={inst.amountDue} size="md" className="text-[var(--ink)]" />
                            {inst.status !== 'paid' && (
                              <p className="text-[14px] text-[var(--ink-soft)]">
                                {t('customers.detail.leftToPay', { amount: formatMoney(inst.remainingAmount) })}
                              </p>
                            )}
                          </div>
                          {inst.status !== 'paid' && (
                            <Button
                              variant="primary"
                              size="sm"
                              leftIcon={<Wallet size={18} />}
                              onClick={() =>
                                setCollectingInstallment({ installment: inst, sale: ss.sale })
                              }
                            >
                              {t('actions.receivePayment')}
                            </Button>
                          )}
                        </Row>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            ))
          )}
        </TabsContent>

        {/* Documents */}
        <TabsContent value="documents" className="space-y-4">
          <div className="flex justify-end">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus size={20} />}
              onClick={() => setDocModalOpen(true)}
            >
              {t('customers.detail.uploadDoc')}
            </Button>
          </div>

          {customerDocs.length === 0 ? (
            <EmptyState
              icon={<FileText size={28} />}
              title={t('customers.detail.noDocsTitle')}
              description={t('customers.detail.noDocsDesc')}
              action={
                <Button variant="primary" leftIcon={<Plus size={20} />} onClick={() => setDocModalOpen(true)}>
                  {t('customers.detail.uploadDoc')}
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {customerDocs.map(doc => (
                <Card key={doc.id} padding="compact" className="space-y-3">
                  <div className="h-32 rounded-[14px] flex items-center justify-center bg-[var(--surface-soft)] overflow-hidden">
                    {doc.type === 'cnic-copy' ? (
                      <div className="text-center space-y-1.5">
                        <EyeOff size={24} className="mx-auto text-[var(--ink-soft)]" />
                        <p className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.idHidden')}</p>
                      </div>
                    ) : doc.fileUrl ? (
                      <img src={doc.fileUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <FileText size={32} className="text-[var(--ink-soft)]" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[15px] font-semibold text-[var(--ink)] truncate">{doc.fileName}</p>
                    {doc.paperNumber && (
                      <p className="text-[14px] text-[var(--ink-soft)]">{doc.paperNumber}</p>
                    )}
                    <p className="text-[14px] text-[var(--ink-soft)]">
                      {formatDateMedium(doc.uploadedAt, i18n.language)}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Voice Notes */}
        <TabsContent value="voice" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-[15px] font-semibold text-[var(--ink-soft)]">
              {t('customers.detail.recordingsCount', { count: voiceNotes.length })}
            </p>
            <VoiceRecorder
              customerId={id!}
              onSaved={() => qc.invalidateQueries({ queryKey: ['voiceNotes', id] })}
            />
          </div>
          {voiceNotes.length === 0 ? (
            <EmptyState
              icon={<Mic size={28} />}
              title={t('customers.detail.noVoiceTitle')}
              description={t('customers.detail.noVoiceDesc')}
            />
          ) : (
            <Stack gap={12}>
              {voiceNotes.map(note => (
                <Card key={note.id} padding="compact">
                  <VoiceNotePlayer note={note} />
                </Card>
              ))}
            </Stack>
          )}
        </TabsContent>
      </Tabs>

      {/* Upload Paper Modal */}
      <ResponsiveModal
        open={docModalOpen}
        onOpenChange={setDocModalOpen}
        title={t('customers.detail.uploadDoc')}
        closeLabel={t('common.close')}
      >
        <div className="space-y-4">
          <Select
            label={t('customers.detail.docType')}
            value={docType}
            onValueChange={v => setDocType(v as DocumentType)}
            options={[
              { value: 'stamp-paper', label: t('documents.types.stamp-paper') },
              { value: 'agreement', label: t('documents.types.agreement') },
              { value: 'cnic-copy', label: t('documents.types.cnic-copy') },
            ]}
          />
          <Input
            label={t('customers.detail.docNumber')}
            value={docPaperNum}
            onChange={e => setDocPaperNum(e.target.value)}
            placeholder="SP-2026-001234"
          />
          <div className="space-y-1.5">
            <label className="text-[15px] font-semibold text-[var(--ink)]">
              {t('customers.detail.docFile')}
            </label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) {
                  setDocFileName(file.name)
                  setDocFileUrl(URL.createObjectURL(file))
                }
              }}
              className="block w-full text-[15px] text-[var(--ink-soft)] file:me-3 file:min-h-[44px] file:px-4 file:rounded-[12px] file:border file:border-[var(--line)] file:bg-[var(--surface-soft)] file:text-[14px] file:font-semibold file:text-[var(--ink)]"
            />
          </div>
          <Button
            size="lg"
            className="w-full"
            leftIcon={<Upload size={20} />}
            loading={docMutation.isPending}
            onClick={() => docMutation.mutate()}
          >
            {t('common.save')}
          </Button>
        </div>
      </ResponsiveModal>

      {/* Collect Payment Sheet */}
      {collectingInstallment && (
        <CollectPaymentSheet
          open={!!collectingInstallment}
          onOpenChange={open => {
            if (!open) setCollectingInstallment(null)
          }}
          installment={collectingInstallment.installment}
          sale={collectingInstallment.sale}
          customerName={customer.name}
          allInstallments={
            saleSummaries.find(ss => ss.sale.id === collectingInstallment.sale.id)?.statuses ?? []
          }
          onSuccess={() => {
            setCollectingInstallment(null)
            qc.invalidateQueries({ queryKey: ['payments'] })
            qc.invalidateQueries({ queryKey: ['dashboard'] })
          }}
        />
      )}
    </Page>
  )
}

function VoiceNotePlayer({
  note,
}: {
  note: {
    id: string
    label: string
    audioUrl: string
    durationSeconds: number
    recordedAt: Date
  }
}) {
  const { t, i18n } = useTranslation()
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const audioRef = useRef<HTMLAudioElement>(null)

  function togglePlay() {
    if (!audioRef.current) return
    if (playing) audioRef.current.pause()
    else audioRef.current.play()
    setPlaying(v => !v)
  }

  if (!note.audioUrl) {
    return (
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Row gap={12}>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-soft)] text-[var(--ink-soft)]">
            <Mic size={20} />
          </div>
          <div>
            <p className="text-[16px] font-semibold text-[var(--ink)]">{note.label}</p>
            <p className="text-[14px] text-[var(--ink-soft)]">
              {formatDuration(note.durationSeconds)} · {formatDateMedium(note.recordedAt, i18n.language)}
            </p>
          </div>
        </Row>
        <span className="text-[14px] text-[var(--ink-soft)]">{t('customers.detail.noAudioFile')}</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <audio
        ref={audioRef}
        src={note.audioUrl}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onEnded={() => setPlaying(false)}
        className="hidden"
      />
      <Button
        variant="secondary"
        size="sm"
        onClick={togglePlay}
        leftIcon={playing ? <Pause size={18} /> : <Play size={18} />}
      >
        {playing ? t('customers.detail.stop') : formatDuration(note.durationSeconds)}
      </Button>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-[var(--ink)] truncate">{note.label}</p>
        <div className="mt-1.5 h-2 w-full bg-[var(--surface-soft)] rounded-full overflow-hidden">
          <div
            className="h-full bg-[var(--brand)] rounded-full transition-all"
            style={{ width: `${(currentTime / Math.max(1, note.durationSeconds)) * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}

function VoiceRecorder({
  customerId,
  onSaved,
}: {
  customerId: string
  onSaved: () => void
}) {
  const { t, i18n } = useTranslation()
  const { admin } = useAuth()
  const [recording, setRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [preview, setPreview] = useState<Blob | null>(null)
  const [permError, setPermError] = useState('')
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  async function startRecording() {
    setPermError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = getPreferredAudioMimeType()
      const mr = new MediaRecorder(stream, { mimeType })
      const newChunks: Blob[] = []
      mr.ondataavailable = e => newChunks.push(e.data)
      mr.onstop = () => {
        const blob = new Blob(newChunks, { type: mimeType })
        setPreview(blob)
        stream.getTracks().forEach(t => t.stop())
      }
      mr.start()
      setMediaRecorder(mr)
      setRecording(true)
      setElapsed(0)
      intervalRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
    } catch (e) {
      if (e instanceof Error && e.name === 'NotAllowedError') {
        setPermError(t('customers.detail.micDenied'))
      } else {
        setPermError(t('customers.detail.micError'))
      }
    }
  }

  function stopRecording() {
    mediaRecorder?.stop()
    setRecording(false)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }

  async function saveRecording() {
    if (!preview) return
    const url = URL.createObjectURL(preview)
    const mimeType = getPreferredAudioMimeType()
    await voiceNoteRepo.create({
      customerId,
      label: formatDateMedium(new Date(), i18n.language),
      audioUrl: url,
      durationSeconds: elapsed,
      mimeType,
      recordedAt: new Date(),
      recordedBy: admin!.id,
    })
    setPreview(null)
    setElapsed(0)
    onSaved()
    showToast(t('customers.detail.voiceSaved'), 'success')
  }

  if (permError) {
    return (
      <div className="flex items-center gap-2 text-[14px] text-[var(--danger-text)]">
        <MicOff size={18} />
        <span>{permError}</span>
      </div>
    )
  }

  if (preview) {
    return (
      <Row gap={8} wrap>
        <span className="text-[14px] text-[var(--ink-soft)]">
          {t('customers.detail.recordingReady', { duration: formatDuration(elapsed) })}
        </span>
        <Button size="sm" variant="primary" leftIcon={<Check size={18} />} onClick={saveRecording}>
          {t('common.save')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<Trash2 size={18} />}
          onClick={() => {
            setPreview(null)
            setElapsed(0)
          }}
        >
          {t('customers.detail.discard')}
        </Button>
      </Row>
    )
  }

  if (recording) {
    return (
      <Row gap={12}>
        <span className="flex h-3 w-3 rounded-full bg-[var(--danger)] animate-pulse" />
        <span className="text-[15px] font-bold text-[var(--ink)] tabular-nums">
          {formatDuration(elapsed)}
        </span>
        <Button size="sm" variant="danger" leftIcon={<Square size={16} />} onClick={stopRecording}>
          {t('customers.detail.stop')}
        </Button>
      </Row>
    )
  }

  return (
    <Button size="sm" variant="secondary" leftIcon={<Mic size={18} />} onClick={startRecording}>
      {t('customers.detail.record')}
    </Button>
  )
}

import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, UserPlus, Check, AlertTriangle, Plus, Wrench } from 'lucide-react'
import { addMonths, format } from 'date-fns'
import { customerRepo, machineRepo, saleRepo, installmentRepo } from '@/data/repositories/mock'
import { Page, PageHeader, Card, Stack, Row, Button, LinkButton, Money } from '@/design/layout'
import { Avatar, Input, Slider, showToast } from '@/design/primitives'
import { generatePlan } from '@/lib/installments'
import { formatMoney } from '@/lib/money'
import { formatDateMedium } from '@/lib/dates'
import { normalizeForSearch } from '@/lib/search'
import { useAuth } from '@/features/auth/AuthContext'
import { useAppModals } from '@/app/AppModalsContext'
import { cn } from '@/design/utils'
import type { Customer, Machine } from '@/data/types'

const MONTH_TICKS = [6, 12, 18, 24, 36]

interface PlanData {
  totalPriceRs: number
  downPaymentRs: number
  numberOfMonths: number
  startDate: string
}

interface WizardState {
  customer: Customer | null
  machine: Machine | null
  plan: PlanData
  stampPaperNumber: string
  skipDocuments: boolean
}

export function NewSalePage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { admin } = useAuth()
  const qc = useQueryClient()

  const [step, setStep] = useState(1)
  const [wizard, setWizard] = useState<WizardState>({
    customer: null,
    machine: null,
    plan: {
      totalPriceRs: 0,
      downPaymentRs: 0,
      numberOfMonths: 24,
      startDate: format(new Date(), 'yyyy-MM-dd'),
    },
    stampPaperNumber: '',
    skipDocuments: false,
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (!wizard.customer || !wizard.machine) throw new Error('Missing data')
      const { totalPriceRs, downPaymentRs, numberOfMonths, startDate } = wizard.plan
      const sale = await saleRepo.create({
        customerId: wizard.customer.id,
        machineId: wizard.machine.id,
        totalPriceRs,
        downPaymentRs,
        numberOfMonths,
        startDate: new Date(startDate),
        createdBy: admin!.id,
        status: 'active',
        hasStampPaper: !wizard.skipDocuments && !!wizard.stampPaperNumber,
        hasCnicCopy: !!wizard.customer.cnicFrontUrl,
        stampPaperNumber: wizard.stampPaperNumber || undefined,
      })
      const installments = generatePlan(sale)
      await installmentRepo.createMany(installments)
      await machineRepo.update(wizard.machine.id, { status: 'on-installment' })
      return sale
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales'] })
      qc.invalidateQueries({ queryKey: ['installments'] })
      qc.invalidateQueries({ queryKey: ['machines'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      showToast(t('newSale.createdToast'), 'success')
      navigate(`/app/customers/${wizard.customer!.id}`)
    },
    onError: e =>
      showToast(e instanceof Error ? e.message : t('newSale.createErrorToast'), 'error'),
  })

  const stepLabels = [
    t('newSale.steps.customer'),
    t('newSale.steps.machine'),
    t('newSale.steps.plan'),
    t('newSale.steps.documents'),
    t('newSale.steps.review'),
  ]

  const canProceed = [
    !!wizard.customer,
    !!wizard.machine,
    wizard.plan.totalPriceRs > 0 &&
      wizard.plan.downPaymentRs < wizard.plan.totalPriceRs &&
      wizard.plan.numberOfMonths >= 1,
    true,
    true,
  ]

  function goNext() {
    if (step < 5) setStep(s => s + 1)
    else mutation.mutate()
  }

  function goBack() {
    if (step > 1) setStep(s => s - 1)
    else navigate(-1)
  }

  return (
    <Page maxWidth="narrow" bottomPad="app">
      <PageHeader
        title={t('newSale.title')}
        subtitle={t('newSale.stepOf', { step, label: stepLabels[step - 1] })}
        onBack={goBack}
        backLabel={t('common.back')}
      />

      {/* Progress stepper */}
      <div
        className="flex gap-2"
        role="progressbar"
        aria-label={t('newSale.stepOf', { step, label: stepLabels[step - 1] })}
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={5}
      >
        {stepLabels.map((title, i) => (
          <div key={title} className="flex-1">
            <div
              className={cn(
                'h-2 rounded-full transition-colors',
                i + 1 < step
                  ? 'bg-[var(--brand)]'
                  : i + 1 === step
                  ? 'bg-[var(--accent)]'
                  : 'bg-[var(--surface-soft)] border border-[var(--line)]'
              )}
            />
          </div>
        ))}
      </div>

      {/* Step Content */}
      {step === 1 && (
        <CustomerStep
          selected={wizard.customer}
          onSelect={c => setWizard(w => ({ ...w, customer: c }))}
          prefilledId={searchParams.get('customer') ?? undefined}
        />
      )}
      {step === 2 && (
        <MachineStep
          selected={wizard.machine}
          onSelect={m =>
            setWizard(w => ({
              ...w,
              machine: m,
              plan: {
                ...w.plan,
                totalPriceRs: w.plan.totalPriceRs || m.priceRs,
                downPaymentRs: w.plan.downPaymentRs || Math.round(m.priceRs * 0.25),
              },
            }))
          }
        />
      )}
      {step === 3 && (
        <PlanStep
          plan={wizard.plan}
          onChange={plan => setWizard(w => ({ ...w, plan }))}
        />
      )}
      {step === 4 && (
        <DocumentsStep
          stampPaperNumber={wizard.stampPaperNumber}
          skip={wizard.skipDocuments}
          onChange={(stampPaperNumber, skip) =>
            setWizard(w => ({ ...w, stampPaperNumber, skipDocuments: skip }))
          }
        />
      )}
      {step === 5 && <ReviewStep wizard={wizard} lang={i18n.language} />}

      {/* Bottom Action Bar */}
      <div className="pt-4 border-t border-[var(--line)]">
        <Row gap={12}>
          {step > 1 && (
            <Button
              variant="secondary"
              size="lg"
              leftIcon={<ArrowLeft size={20} className="rtl:rotate-180" />}
              onClick={goBack}
            >
              {t('common.back')}
            </Button>
          )}
          <Button
            variant="primary"
            size="lg"
            className="flex-1"
            disabled={!canProceed[step - 1]}
            loading={mutation.isPending}
            onClick={goNext}
            leftIcon={step === 5 ? <Check size={20} /> : undefined}
            rightIcon={step < 5 ? <ArrowRight size={20} className="rtl:rotate-180" /> : undefined}
          >
            {step === 5 ? t('newSale.confirmSale') : t('newSale.next')}
          </Button>
        </Row>
      </div>
    </Page>
  )
}

function CustomerStep({
  selected,
  onSelect,
  prefilledId,
}: {
  selected: Customer | null
  onSelect: (c: Customer) => void
  prefilledId?: string
}) {
  const { t } = useTranslation()
  const { openAddCustomer } = useAppModals()
  const [search, setSearch] = useState('')
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customerRepo.list(),
  })

  useEffect(() => {
    if (prefilledId && !selected && customers.length > 0) {
      const match = customers.find(c => c.id === prefilledId)
      if (match) onSelect(match)
    }
  }, [prefilledId, selected, customers, onSelect])

  const filtered = search
    ? customers.filter(
        c =>
          normalizeForSearch(c.name).includes(normalizeForSearch(search)) ||
          c.phone.includes(search)
      )
    : customers.slice(0, 8)

  return (
    <Stack gap={16}>
      <p className="text-[16px] text-[var(--ink-soft)]">{t('newSale.selectCustomerPrompt')}</p>

      <Input
        label={t('newSale.searchCustomers')}
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder={t('app.topBar.searchPlaceholder')}
        dir="auto"
      />

      <Stack gap={8}>
        {filtered.map(c => {
          const isSelected = selected?.id === c.id
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c)}
              className={cn(
                'w-full flex items-center gap-3 p-4 min-h-[64px] rounded-[16px] border transition-colors text-start cursor-pointer',
                isSelected
                  ? 'border-[var(--brand)] bg-[var(--brand-tint)]'
                  : 'border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-soft)]'
              )}
            >
              <Avatar name={c.name} src={c.photoUrl} size="48" />
              <div className="flex-1 min-w-0">
                <p className="text-[17px] font-semibold text-[var(--ink)] truncate" dir="auto">
                  {c.name}
                </p>
                <p className="text-[14px] text-[var(--ink-soft)] truncate">
                  {c.phone} · {c.city}
                </p>
              </div>
              {isSelected && <Check size={20} className="text-[var(--brand-text)] shrink-0" />}
            </button>
          )
        })}

        <Button
          variant="secondary"
          size="lg"
          leftIcon={<UserPlus size={20} />}
          onClick={() => openAddCustomer(search)}
        >
          {t('newSale.addNewCustomer')}
        </Button>
      </Stack>
    </Stack>
  )
}

function MachineStep({
  selected,
  onSelect,
}: {
  selected: Machine | null
  onSelect: (m: Machine) => void
}) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const { data: machines = [] } = useQuery({
    queryKey: ['machines'],
    queryFn: () => machineRepo.list(),
  })

  const available = machines.filter(m => m.status === 'available')
  const filtered = search
    ? available.filter(
        m =>
          `${m.brand} ${m.model}`.toLowerCase().includes(search.toLowerCase()) ||
          m.chassisNumber.toLowerCase().includes(search.toLowerCase())
      )
    : available

  return (
    <Stack gap={16}>
      <p className="text-[16px] text-[var(--ink-soft)]">{t('newSale.selectMachinePrompt')}</p>

      <Input
        label={t('newSale.searchMachines')}
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder={t('newSale.searchMachines')}
      />

      {filtered.length === 0 ? (
        <Card className="text-center space-y-4">
          <p className="text-[16px] text-[var(--ink-soft)]">{t('newSale.noAvailableMachines')}</p>
          <LinkButton to="/app/machines/new" variant="primary" leftIcon={<Plus size={20} />}>
            {t('newSale.addOne')}
          </LinkButton>
        </Card>
      ) : (
        <Stack gap={8}>
          {filtered.map(m => {
            const isSelected = selected?.id === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelect(m)}
                className={cn(
                  'w-full flex items-center gap-3 p-4 min-h-[72px] rounded-[16px] border transition-colors text-start cursor-pointer',
                  isSelected
                    ? 'border-[var(--brand)] bg-[var(--brand-tint)]'
                    : 'border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-soft)]'
                )}
              >
                <div className="h-14 w-16 rounded-[12px] bg-[var(--surface-soft)] border border-[var(--line)] flex items-center justify-center shrink-0 overflow-hidden">
                  {m.photoUrls.length > 0 ? (
                    <img src={m.photoUrls[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Wrench size={20} className="text-[var(--ink-soft)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[17px] font-semibold text-[var(--ink)] truncate">
                    {m.brand} {m.model}
                  </p>
                  <p className="text-[14px] text-[var(--ink-soft)] truncate">
                    {m.year} · {m.chassisNumber}
                  </p>
                </div>
                <div className="text-end shrink-0">
                  <Money amount={m.priceRs} size="row" className="text-[var(--ink)]" />
                </div>
                {isSelected && <Check size={20} className="text-[var(--brand-text)] shrink-0" />}
              </button>
            )
          })}
        </Stack>
      )}
    </Stack>
  )
}

function PlanStep({ plan, onChange }: { plan: PlanData; onChange: (p: PlanData) => void }) {
  const { t, i18n } = useTranslation()
  const principal = Math.max(0, plan.totalPriceRs - plan.downPaymentRs)
  const baseInstallment =
    plan.numberOfMonths > 0 ? Math.floor(principal / plan.numberOfMonths) : 0
  const remainder =
    plan.numberOfMonths > 0 ? principal - baseInstallment * plan.numberOfMonths : 0
  const lastInstallment = baseInstallment + remainder

  const previewSchedule =
    plan.numberOfMonths > 0 && baseInstallment > 0
      ? Array.from({ length: Math.min(plan.numberOfMonths, 36) }, (_, i) => ({
          num: i + 1,
          date: addMonths(new Date(plan.startDate), i),
          amount: i === plan.numberOfMonths - 1 ? lastInstallment : baseInstallment,
        }))
      : []

  const downPctError = plan.downPaymentRs >= plan.totalPriceRs && plan.totalPriceRs > 0

  return (
    <Stack gap={24}>
      <p className="text-[16px] text-[var(--ink-soft)]">{t('newSale.planPrompt')}</p>

      {/* Dark Calculator Panel with proper padding, large figures, 48px slider thumb & large month buttons */}
      <div className="night-panel-gradient rounded-[28px] p-6 lg:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="sale-total-price" className="text-[14px] font-semibold text-[var(--on-night-soft)] block">
              {t('newSale.totalPrice')}
            </label>
            <input
              id="sale-total-price"
              type="number"
              inputMode="numeric"
              value={plan.totalPriceRs || ''}
              onChange={e => onChange({ ...plan, totalPriceRs: parseInt(e.target.value) || 0 })}
              className="w-full min-h-[48px] px-4 rounded-[14px] bg-[var(--night-panel)] text-[var(--on-night)] text-[18px] font-bold tabular-nums border border-[var(--night-line)] outline-none focus:border-[var(--accent)]"
              placeholder="15000000"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="sale-down-payment" className="text-[14px] font-semibold text-[var(--on-night-soft)] block">
              {t('newSale.downPayment')}
            </label>
            <input
              id="sale-down-payment"
              type="number"
              inputMode="numeric"
              value={plan.downPaymentRs || ''}
              onChange={e => onChange({ ...plan, downPaymentRs: parseInt(e.target.value) || 0 })}
              className={cn(
                'w-full min-h-[48px] px-4 rounded-[14px] bg-[var(--night-panel)] text-[var(--on-night)] text-[18px] font-bold tabular-nums border outline-none focus:border-[var(--accent)]',
                downPctError ? 'border-[var(--danger)]' : 'border-[var(--night-line)]'
              )}
              placeholder="3000000"
            />
            {downPctError && (
              <p className="text-[14px] text-[var(--on-night-danger)]">{t('newSale.downPaymentError')}</p>
            )}
          </div>
        </div>

        {/* Large Monthly Payment Display */}
        {baseInstallment > 0 && (
          <div className="rounded-[20px] bg-[var(--night-panel)] p-5 text-center space-y-1">
            <p className="text-[14px] font-semibold text-[var(--on-night-soft)]">
              {t('newSale.monthlyPayment')}
            </p>
            <div>
              <Money amount={baseInstallment} size="kpi" align="center" className="text-[var(--on-night)]" />
            </div>
            {remainder !== 0 && (
              <p className="text-[14px] text-[var(--on-night-soft)]">
                {t('newSale.lastPaymentNote', { amount: formatMoney(lastInstallment) })}
              </p>
            )}
          </div>
        )}

        {/* Months Slider with 48px thumb & large month buttons */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="sale-months-num" className="text-[15px] font-semibold text-[var(--on-night)]">
              {t('newSale.monthsLabel')}
            </label>
            <input
              id="sale-months-num"
              type="number"
              inputMode="numeric"
              min={1}
              max={60}
              value={plan.numberOfMonths}
              onChange={e =>
                onChange({ ...plan, numberOfMonths: Math.min(60, Math.max(1, parseInt(e.target.value) || 1)) })
              }
              className="w-20 min-h-[44px] px-3 rounded-[12px] bg-[var(--night-panel)] text-[var(--on-night)] text-[16px] font-bold text-center tabular-nums border border-[var(--night-line)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <Slider
            value={[plan.numberOfMonths]}
            onValueChange={val => onChange({ ...plan, numberOfMonths: val[0] })}
            min={1}
            max={60}
            step={1}
            ariaLabel={t('newSale.monthsLabel')}
          />

          <div className="flex flex-wrap justify-between gap-2 pt-1">
            {MONTH_TICKS.map(tick => (
              <button
                key={tick}
                type="button"
                onClick={() => onChange({ ...plan, numberOfMonths: tick })}
                className={cn(
                  'min-h-[44px] min-w-[48px] px-3 rounded-[12px] text-[15px] font-semibold tabular-nums transition-colors cursor-pointer',
                  plan.numberOfMonths === tick
                    ? 'bg-[var(--brand)] text-white'
                    : 'bg-[var(--night-panel)] text-[var(--on-night-soft)] hover:text-[var(--on-night)]'
                )}
              >
                {tick}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Row */}
        {plan.totalPriceRs > 0 && (
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[var(--night-line)]">
            <div>
              <p className="text-[14px] text-[var(--on-night-soft)]">{t('customers.detail.totalValue')}</p>
              <Money amount={plan.totalPriceRs} size="sm" compact align="start" className="text-[var(--on-night)]" />
            </div>
            <div>
              <p className="text-[14px] text-[var(--on-night-soft)]">{t('newSale.principal')}</p>
              <Money amount={principal} size="sm" compact align="start" className="text-[var(--on-night)]" />
            </div>
            <div>
              <p className="text-[14px] text-[var(--on-night-soft)]">{t('newSale.installmentsCount')}</p>
              <p className="text-[15px] font-bold text-[var(--on-night)] tabular-nums">
                {plan.numberOfMonths}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Start Date */}
      <Input
        label={t('newSale.firstDueDate')}
        type="date"
        value={plan.startDate}
        onChange={e => onChange({ ...plan, startDate: e.target.value })}
      />

      {/* Preview Schedule */}
      {previewSchedule.length > 0 && (
        <div className="space-y-2">
          <p className="text-[15px] font-semibold text-[var(--ink)]">{t('newSale.schedulePreview')}</p>
          <Card padding="none" clip className="max-h-64 overflow-y-auto">
            <div className="divide-y divide-[var(--line)]">
              {previewSchedule.map(row => (
                <div key={row.num} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-[14px] font-semibold text-[var(--ink-soft)] tabular-nums">
                    #{row.num}
                  </span>
                  <span className="text-[15px] text-[var(--ink)]">
                    {formatDateMedium(row.date, i18n.language)}
                  </span>
                  <Money amount={row.amount} size="sm" className="text-[var(--ink)]" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </Stack>
  )
}

function DocumentsStep({
  stampPaperNumber,
  skip,
  onChange,
}: {
  stampPaperNumber: string
  skip: boolean
  onChange: (number: string, skip: boolean) => void
}) {
  const { t } = useTranslation()
  return (
    <Stack gap={16}>
      <p className="text-[16px] text-[var(--ink-soft)]">{t('newSale.docsPrompt')}</p>

      <Input
        label={t('newSale.stampPaperNumber')}
        value={stampPaperNumber}
        onChange={e => onChange(e.target.value, skip)}
        placeholder="SP-2026-001234"
        disabled={skip}
      />

      <Card className="bg-[var(--surface-soft)] text-center">
        <p className="text-[15px] text-[var(--ink-soft)]">{t('newSale.photoAfterNote')}</p>
      </Card>

      <button
        type="button"
        onClick={() => onChange(stampPaperNumber, !skip)}
        className={cn(
          'flex items-center gap-3 min-h-[48px] px-4 rounded-[14px] border text-[15px] font-semibold transition-colors text-start cursor-pointer',
          skip
            ? 'border-[var(--warn)] bg-[var(--warn-bg)] text-[var(--warn-text)]'
            : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'
        )}
      >
        <div
          className={cn(
            'h-6 w-6 rounded-[6px] border-2 flex items-center justify-center shrink-0',
            skip ? 'border-[var(--warn)] bg-[var(--surface)]' : 'border-[var(--line)]'
          )}
        >
          {skip && <Check size={16} className="text-[var(--warn-text)]" />}
        </div>
        <span>{t('newSale.skipDocs')}</span>
      </button>

      {skip && (
        <p className="text-[14px] font-medium bg-[var(--warn-bg)] text-[var(--warn-text)] rounded-[14px] px-4 py-3">
          {t('newSale.skipDocsNote')}
        </p>
      )}
    </Stack>
  )
}

function ReviewStep({ wizard, lang }: { wizard: WizardState; lang: string }) {
  const { t } = useTranslation()
  const { customer, machine, plan } = wizard
  if (!customer || !machine) return null

  const principal = plan.totalPriceRs - plan.downPaymentRs
  const monthlyPayment = plan.numberOfMonths > 0 ? Math.floor(principal / plan.numberOfMonths) : 0
  const remainder = principal - monthlyPayment * plan.numberOfMonths
  const lastPayment = monthlyPayment + remainder

  return (
    <Stack gap={16}>
      <p className="text-[16px] text-[var(--ink-soft)]">{t('newSale.reviewPrompt')}</p>

      <Card className="space-y-4">
        <Row gap={12} className="pb-4 border-b border-[var(--line)]">
          <Avatar name={customer.name} src={customer.photoUrl} size="48" />
          <div className="min-w-0">
            <p className="text-[17px] font-semibold text-[var(--ink)] truncate" dir="auto">
              {customer.name}
            </p>
            <p className="text-[14px] text-[var(--ink-soft)]">
              {customer.phone} · {customer.city}
            </p>
          </div>
        </Row>

        <Row gap={12} className="pb-4 border-b border-[var(--line)]">
          <div className="h-12 w-12 rounded-[12px] bg-[var(--surface-soft)] flex items-center justify-center shrink-0">
            <Wrench size={20} className="text-[var(--ink-soft)]" />
          </div>
          <div className="min-w-0">
            <p className="text-[17px] font-semibold text-[var(--ink)] truncate">
              {machine.brand} {machine.model}
            </p>
            <p className="text-[14px] text-[var(--ink-soft)]">{machine.chassisNumber}</p>
          </div>
        </Row>

        <div className="space-y-2.5 text-[15px]">
          <div className="flex justify-between gap-3">
            <span className="text-[var(--ink-soft)]">{t('newSale.totalPrice')}</span>
            <Money amount={plan.totalPriceRs} size="sm" className="text-[var(--ink)]" />
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--ink-soft)]">{t('newSale.downPayment')}</span>
            <Money amount={plan.downPaymentRs} size="sm" className="text-[var(--ink)]" />
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--ink-soft)]">{t('newSale.principal')}</span>
            <Money amount={principal} size="sm" className="text-[var(--ink)]" />
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--ink-soft)]">{t('newSale.monthlyPayment')}</span>
            <Money amount={monthlyPayment} size="md" className="text-[var(--brand-text)]" />
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--ink-soft)]">{t('newSale.monthsLabel')}</span>
            <span className="font-bold text-[var(--ink)] tabular-nums">{plan.numberOfMonths}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--ink-soft)]">{t('newSale.lastPaymentNote', { amount: '' }).replace(/[:\s]+$/, '')}</span>
            <Money amount={lastPayment} size="sm" className="text-[var(--ink)]" />
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--ink-soft)]">{t('newSale.firstDueDate')}</span>
            <span className="font-semibold text-[var(--ink)]">
              {formatDateMedium(plan.startDate, lang)}
            </span>
          </div>
        </div>

        {wizard.skipDocuments && (
          <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--warn-text)] bg-[var(--warn-bg)] rounded-[12px] px-4 py-3">
            <AlertTriangle size={18} className="shrink-0" />
            <span>{t('newSale.skipDocsNote')}</span>
          </div>
        )}
      </Card>
    </Stack>
  )
}

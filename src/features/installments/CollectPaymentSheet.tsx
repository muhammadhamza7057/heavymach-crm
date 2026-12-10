import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, CheckCircle2, ArrowLeft, Check } from 'lucide-react'
import { paymentRepo } from '@/data/repositories/mock'
import { Button, Input, Select, ResponsiveModal, Money, showToast } from '@/design/primitives'
import { allocatePayment } from '@/lib/installments'
import { formatMoney, amountInWords } from '@/lib/money'
import { formatDateMedium } from '@/lib/dates'
import { useAuth } from '@/features/auth/AuthContext'
import { useAppModals } from '@/app/AppModalsContext'
import type { InstallmentWithStatus, Sale, PaymentMethod } from '@/data/types'
import { cn } from '@/design/utils'
import { format } from 'date-fns'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  installment: InstallmentWithStatus
  sale: Sale
  customerName: string
  allInstallments: InstallmentWithStatus[]
  onSuccess: () => void
}

export function CollectPaymentSheet({
  open,
  onOpenChange,
  installment,
  sale,
  customerName,
  allInstallments,
  onSuccess,
}: Props) {
  const { t, i18n } = useTranslation()
  const { admin } = useAuth()
  const { setAnyOverlayOpen } = useAppModals()
  const qc = useQueryClient()
  const [step, setStep] = useState<'entry' | 'confirm'>('entry')
  const [formData, setFormData] = useState<FormData | null>(null)

  const schema = z.object({
    amount: z.number().int().min(1, t('collectPayment.amountRequired')),
    method: z.enum(['cash', 'bank-transfer', 'cheque', 'other']),
    note: z.string().optional(),
    date: z.string().min(1, t('collectPayment.dateRequired')),
  })
  type FormData = z.infer<typeof schema>

  const methodOptions = [
    { value: 'cash', label: t('collectPayment.methods.cash') },
    { value: 'bank-transfer', label: t('collectPayment.methods.bank-transfer') },
    { value: 'cheque', label: t('collectPayment.methods.cheque') },
    { value: 'other', label: t('collectPayment.methods.other') },
  ]

  useEffect(() => {
    setAnyOverlayOpen(open)
    return () => setAnyOverlayOpen(false)
  }, [open, setAnyOverlayOpen])

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: installment.remainingAmount,
      method: 'cash',
      date: format(new Date(), 'yyyy-MM-dd'),
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        amount: installment.remainingAmount,
        method: 'cash',
        date: format(new Date(), 'yyyy-MM-dd'),
        note: '',
      })
      setStep('entry')
      setFormData(null)
    }
  }, [open, installment.id, installment.remainingAmount, reset])

  const amount = watch('amount')
  const allocation = amount && amount > 0 ? allocatePayment(allInstallments, amount) : null
  const totalRemaining = allInstallments.reduce((s, i) => s + i.remainingAmount, 0)
  const isOverpayment = (amount || 0) > totalRemaining

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      paymentRepo.create({
        saleId: sale.id,
        amount: data.amount,
        date: new Date(data.date),
        method: data.method as PaymentMethod,
        note: data.note,
        recordedBy: admin!.id,
        isReversed: false,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payments'] })
      qc.invalidateQueries({ queryKey: ['installments'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      showToast(t('collectPayment.savedToast'), 'success')
      onSuccess()
    },
    onError: () => showToast(t('collectPayment.saveErrorToast'), 'error'),
  })

  function onSubmitStep1(data: FormData) {
    setFormData(data)
    setStep('confirm')
  }

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) {
      setStep('entry')
      setFormData(null)
    }
    onOpenChange(nextOpen)
  }

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={handleClose}
      closeLabel={t('common.close')}
      title={step === 'entry' ? t('collectPayment.title') : t('collectPayment.confirmTitle')}
      description={
        step === 'entry'
          ? `${customerName} · ${t('collectPayment.subtitle', {
              num: installment.installmentNumber,
              amount: formatMoney(installment.remainingAmount),
            })}`
          : t('collectPayment.confirmSubtitle')
      }
    >
      {step === 'entry' ? (
        <form onSubmit={handleSubmit(onSubmitStep1)} className="space-y-4">
          <Input
            label={t('collectPayment.amountLabel')}
            type="number"
            inputMode="numeric"
            {...register('amount', { valueAsNumber: true })}
            error={errors.amount?.message}
            className="min-h-[56px] text-[22px] font-bold tabular-nums"
          />

          {allocation && (
            <div
              className={cn(
                'rounded-[14px] p-4 text-[14px] font-medium',
                isOverpayment
                  ? 'bg-[var(--warn-bg)] text-[var(--warn-text)]'
                  : 'bg-[var(--brand-tint)] text-[var(--brand-text)]'
              )}
            >
              <p>{allocation.description}</p>
              {isOverpayment && (
                <p className="mt-1.5 flex items-center gap-1.5">
                  <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
                  <span>
                    {t('collectPayment.exceedsWarning', { total: formatMoney(totalRemaining) })}
                  </span>
                </p>
              )}
            </div>
          )}

          <Select
            label={t('collectPayment.methodLabel')}
            value={watch('method')}
            onValueChange={v => setValue('method', v as PaymentMethod)}
            options={methodOptions}
          />

          <Input
            label={t('collectPayment.dateLabel')}
            type="date"
            {...register('date')}
            error={errors.date?.message}
          />

          <Input
            label={t('collectPayment.noteLabel')}
            type="text"
            placeholder={t('collectPayment.notePlaceholder')}
            {...register('note')}
          />

          <Button type="submit" size="lg" className="w-full" leftIcon={<CheckCircle2 size={20} />}>
            {t('collectPayment.reviewBtn')}
          </Button>
        </form>
      ) : formData ? (
        <div className="space-y-5">
          {/* Plain-language confirmation sentence */}
          <div className="rounded-[20px] bg-[var(--surface-soft)] border border-[var(--line)] p-5 text-center space-y-2">
            <p className="text-[18px] font-semibold text-[var(--ink)] leading-snug">
              {t('collectPayment.confirmPrompt', {
                amount: formatMoney(formData.amount),
                customer: customerName,
              })}
            </p>
            <div>
              <Money amount={formData.amount} size="xl" align="center" className="text-[var(--brand-text)]" />
            </div>
            {!i18n.language?.startsWith('ur') && (
              <p className="text-[14px] text-[var(--ink-soft)] italic">
                {amountInWords(formData.amount)}
              </p>
            )}
          </div>

          <div className="space-y-2.5 text-[15px] rounded-[16px] border border-[var(--line)] p-4">
            <div className="flex justify-between gap-3">
              <span className="text-[var(--ink-soft)]">{t('collectPayment.methodLabel')}</span>
              <span className="font-semibold text-[var(--ink)]">
                {methodOptions.find(m => m.value === formData.method)?.label ?? formData.method}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--ink-soft)]">{t('collectPayment.dateLabel')}</span>
              <span className="font-semibold text-[var(--ink)]">
                {formatDateMedium(formData.date, i18n.language)}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--ink-soft)]">{t('common.installmentNum', { num: installment.installmentNumber })}</span>
              <span className="font-semibold text-[var(--ink)]">{customerName}</span>
            </div>
            {formData.note && (
              <div className="flex justify-between gap-3">
                <span className="text-[var(--ink-soft)]">{t('collectPayment.noteLabel')}</span>
                <span className="font-semibold text-[var(--ink)]">{formData.note}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              variant="secondary"
              size="lg"
              leftIcon={<ArrowLeft size={18} className="rtl:rotate-180" />}
              onClick={() => setStep('entry')}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              leftIcon={<Check size={20} />}
              loading={mutation.isPending}
              onClick={() => mutation.mutate(formData)}
            >
              {t('collectPayment.yesSave')}
            </Button>
          </div>
        </div>
      ) : null}
    </ResponsiveModal>
  )
}

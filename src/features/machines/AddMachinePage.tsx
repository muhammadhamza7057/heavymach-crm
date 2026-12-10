import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check, ArrowRight, ArrowLeft } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { machineRepo } from '@/data/repositories/mock'
import { Page, PageHeader, Card, Button, Row } from '@/design/layout'
import { Input, Select, showToast } from '@/design/primitives'
import { useAuth } from '../auth/AuthContext'
import type { MachineCategory } from '@/data/types'

const currentYear = new Date().getFullYear()

export function AddMachinePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { admin } = useAuth()
  const qc = useQueryClient()
  const [step, setStep] = useState<1 | 2>(1)

  const schema = z.object({
    category: z.enum(['excavator', 'loader', 'roller', 'dump-truck', 'forklift', 'crane', 'backhoe', 'other']),
    brand: z.string().min(1, t('machines.fields.brand')),
    model: z.string().min(1, t('machines.fields.model')),
    year: z.number().int().min(1990).max(currentYear + 1),
    priceRs: z.number().int().min(1, t('machines.fields.price')),
    chassisNumber: z.string().min(3, t('machines.fields.chassis')),
    engineNumber: z.string().min(3, t('machines.fields.engine')),
    details: z.string().optional(),
  })
  type FormData = z.infer<typeof schema>

  const categories = [
    { value: 'excavator', label: t('machines.categories.excavator') },
    { value: 'loader', label: t('machines.categories.loader') },
    { value: 'roller', label: t('machines.categories.roller') },
    { value: 'dump-truck', label: t('machines.categories.dump-truck') },
    { value: 'forklift', label: t('machines.categories.forklift') },
    { value: 'crane', label: t('machines.categories.crane') },
    { value: 'backhoe', label: t('machines.categories.backhoe') },
    { value: 'other', label: t('machines.categories.other') },
  ]

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { year: currentYear },
  })

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      machineRepo.create({
        ...data,
        photoUrls: [],
        status: 'available',
        createdBy: admin!.id,
      }),
    onSuccess: machine => {
      qc.invalidateQueries({ queryKey: ['machines'] })
      showToast(t('machines.savedToast'), 'success')
      navigate(`/app/machines/${machine.id}`)
    },
    onError: () => showToast(t('machines.saveErrorToast'), 'error'),
  })

  async function goStep2() {
    const ok = await trigger(['category', 'brand', 'model', 'year', 'priceRs'])
    if (ok) setStep(2)
  }

  return (
    <Page maxWidth="narrow" bottomPad="app">
      <PageHeader
        title={t('machines.addTitle')}
        backTo="/app/machines"
        backLabel={t('common.back')}
      />

      <Card>
        <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-5">
          {step === 1 ? (
            <>
              <Select
                label={t('machines.fields.category')}
                value={watch('category')}
                onValueChange={v => setValue('category', v as MachineCategory, { shouldValidate: true })}
                options={categories}
                placeholder={t('machines.fields.selectCategory')}
                error={errors.category?.message}
              />
              <Input
                label={t('machines.fields.brand')}
                {...register('brand')}
                error={errors.brand?.message}
                placeholder="Caterpillar"
              />
              <Input
                label={t('machines.fields.model')}
                {...register('model')}
                error={errors.model?.message}
                placeholder="320D"
              />
              <Input
                label={t('machines.fields.year')}
                type="number"
                inputMode="numeric"
                {...register('year', { valueAsNumber: true })}
                error={errors.year?.message}
              />
              <Input
                label={t('machines.fields.price')}
                type="number"
                inputMode="numeric"
                {...register('priceRs', { valueAsNumber: true })}
                error={errors.priceRs?.message}
                placeholder="15000000"
              />
              <Button
                type="button"
                size="lg"
                className="w-full"
                rightIcon={<ArrowRight size={20} className="rtl:rotate-180" />}
                onClick={goStep2}
              >
                {t('newSale.next')}
              </Button>
            </>
          ) : (
            <>
              <Input
                label={t('machines.fields.chassis')}
                {...register('chassisNumber')}
                error={errors.chassisNumber?.message}
              />
              <Input
                label={t('machines.fields.engine')}
                {...register('engineNumber')}
                error={errors.engineNumber?.message}
              />
              <Input
                label={t('machines.fields.details')}
                {...register('details')}
              />
              <div className="flex flex-col-reverse sm:flex-row gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  leftIcon={<ArrowLeft size={18} className="rtl:rotate-180" />}
                  onClick={() => setStep(1)}
                  className="sm:flex-1"
                >
                  {t('common.back')}
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  loading={mutation.isPending}
                  leftIcon={<Check size={20} />}
                  className="sm:flex-1"
                >
                  {t('machines.saveMachine')}
                </Button>
              </div>
            </>
          )}
        </form>
      </Card>
    </Page>
  )
}

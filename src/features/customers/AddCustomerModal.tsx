import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRef, useState, useEffect } from 'react'
import { Camera, Upload, Check } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { customerRepo } from '@/data/repositories/mock'
import { Button, Input, Select, ResponsiveModal, showToast } from '@/design/primitives'
import { compressImage, cropToSquare } from '@/lib/media'
import { useAuth } from '../auth/AuthContext'
import { useAppModals } from '@/app/AppModalsContext'
import type { Customer } from '@/data/types'

const CITIES = [
  'Islamabad', 'Rawalpindi', 'Lahore', 'Peshawar', 'Faisalabad',
  'Multan', 'Karachi', 'Quetta', 'Sialkot', 'Gujranwala',
]

interface AddCustomerFormProps {
  initialName?: string
  onSaved: (customer: Customer) => void
  onCancel?: () => void
}

export function AddCustomerForm({ initialName = '', onSaved, onCancel }: AddCustomerFormProps) {
  const { t } = useTranslation()
  const { admin } = useAuth()
  const qc = useQueryClient()
  const photoRef = useRef<HTMLInputElement>(null)
  const [photoPreview, setPhotoPreview] = useState<string>('')
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null)

  const schema = z.object({
    name: z.string().min(2, t('customers.validation.nameMin')),
    phone: z.string().min(1, t('customers.validation.phoneReq')),
    cnic: z.string().regex(/^\d{5}-\d{7}-\d$/, t('customers.validation.cnicFormat')),
    address: z.string().min(5, t('customers.validation.addressMin')),
    city: z.string().min(2, t('customers.validation.cityReq')),
  })
  type FormData = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: initialName },
  })

  useEffect(() => {
    reset({ name: initialName })
    setPhotoPreview('')
    setPhotoBlob(null)
  }, [initialName, reset])

  const mutation = useMutation({
    mutationFn: async (data: FormData) => {
      let photoUrl = photoPreview
      if (photoBlob) {
        photoUrl = URL.createObjectURL(photoBlob)
      }
      return customerRepo.create({
        ...data,
        photoUrl: photoUrl || undefined,
        createdBy: admin!.id,
        remindersPaused: false,
      })
    },
    onSuccess: customer => {
      qc.invalidateQueries({ queryKey: ['customers'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      showToast(t('customers.savedToast'), 'success')
      onSaved(customer)
    },
    onError: () => showToast(t('customers.saveErrorToast'), 'error'),
  })

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const compressed = await compressImage(file)
      const cropped = await cropToSquare(compressed)
      const url = URL.createObjectURL(cropped)
      setPhotoPreview(url)
      setPhotoBlob(cropped)
    } catch {
      showToast(t('customers.photoErrorToast'), 'error')
    }
  }

  return (
    <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-5">
      {/* Photo First */}
      <div className="flex flex-col items-center gap-3 p-4 rounded-[16px] bg-[var(--surface-soft)] border border-[var(--line)]">
        <div className="h-24 w-24 rounded-full overflow-hidden bg-[var(--surface)] border-2 border-[var(--line)] flex items-center justify-center">
          {photoPreview ? (
            <img src={photoPreview} alt="" className="h-full w-full object-cover" />
          ) : (
            <Camera size={32} className="text-[var(--ink-soft)]" aria-hidden="true" />
          )}
        </div>
        <input
          ref={photoRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handlePhoto}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          <Button
            type="button"
            variant="secondary"
            size="md"
            leftIcon={<Camera size={20} />}
            onClick={() => {
              if (photoRef.current) {
                photoRef.current.setAttribute('capture', 'environment')
                photoRef.current.click()
              }
            }}
          >
            {t('customers.takePhoto')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            leftIcon={<Upload size={20} />}
            onClick={() => {
              if (photoRef.current) {
                photoRef.current.removeAttribute('capture')
                photoRef.current.click()
              }
            }}
          >
            {t('customers.chooseGallery')}
          </Button>
        </div>
      </div>

      {/* 5 large fields with labels above */}
      <Input
        label={t('customers.fullName')}
        placeholder={t('customers.fullNamePlaceholder')}
        dir="auto"
        {...register('name')}
        error={errors.name?.message}
      />

      <Input
        label={t('customers.phone')}
        placeholder={t('customers.phonePlaceholder')}
        type="tel"
        inputMode="tel"
        {...register('phone')}
        error={errors.phone?.message}
      />

      <Input
        label={t('customers.cnic')}
        placeholder={t('customers.cnicPlaceholder')}
        inputMode="numeric"
        {...register('cnic')}
        error={errors.cnic?.message}
      />

      <Input
        label={t('customers.address')}
        placeholder={t('customers.addressPlaceholder')}
        dir="auto"
        {...register('address')}
        error={errors.address?.message}
      />

      <Select
        label={t('customers.city')}
        value={watch('city')}
        onValueChange={v => setValue('city', v, { shouldValidate: true })}
        options={CITIES.map(c => ({ value: c, label: c }))}
        placeholder={t('customers.selectCity')}
        error={errors.city?.message}
      />

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="secondary" size="lg" onClick={onCancel} className="sm:flex-1">
            {t('common.cancel')}
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          loading={mutation.isPending}
          leftIcon={<Check size={20} />}
          className="sm:flex-1"
        >
          {t('customers.saveCustomer')}
        </Button>
      </div>
    </form>
  )
}

export function AddCustomerModal({ onCustomerCreated }: { onCustomerCreated: (c: Customer) => void }) {
  const { t } = useTranslation()
  const { addCustomerOpen, addCustomerInitialName, closeAddCustomer } = useAppModals()

  return (
    <ResponsiveModal
      open={addCustomerOpen}
      onOpenChange={open => {
        if (!open) closeAddCustomer()
      }}
      title={t('customers.addTitle')}
      description={t('customers.addSubtitle')}
      closeLabel={t('common.close')}
    >
      <AddCustomerForm
        initialName={addCustomerInitialName}
        onSaved={customer => {
          closeAddCustomer()
          onCustomerCreated(customer)
        }}
        onCancel={closeAddCustomer}
      />
    </ResponsiveModal>
  )
}

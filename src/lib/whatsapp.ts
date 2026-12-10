import { formatMoney } from './money'
import { formatDateMedium } from './dates'
import type { Customer, InstallmentWithStatus } from '@/data/types'

export function buildReminderWhatsAppUrl(
  customer: Customer,
  installment: InstallmentWithStatus,
  shopName = 'HeavyMach Dealers',
  lang = 'ur'
): string {
  const digits = customer.phone.replace(/[^0-9]/g, '')
  const amountText = formatMoney(installment.remainingAmount)
  const dateText = formatDateMedium(installment.dueDate, lang)
  const msg = encodeURIComponent(
    `السلام علیکم ${customer.name}، آپ کی قسط نمبر ${installment.installmentNumber} کی رقم ${amountText} مورخہ ${dateText} کو واجب الادا ہے۔ براہ کرم ادائیگی یقینی بنائیں۔ شکریہ۔ - ${shopName}`
  )
  return `https://wa.me/${digits}?text=${msg}`
}

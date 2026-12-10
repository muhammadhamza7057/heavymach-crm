import type { MachineCategory } from '@/data/types'
import dealershipYardPhoto from '@/assets/dealership-yard.jpg'

export interface BusinessCategoryConfig {
  id: MachineCategory
  en: string
  ur: string
}

export interface BusinessConfig {
  name: string
  nameUrdu: string
  shortName: string
  shortNameUrdu: string
  heroHeadlineEn: string
  heroHeadlineUr: string
  heroSubtitleEn: string
  heroSubtitleUr: string
  phone: string
  whatsapp: string
  addressEn: string
  addressUr: string
  cityEn: string
  cityUr: string
  openingHoursEn: string
  openingHoursUr: string
  seoTitle: string
  seoDescription: string
  yardImageUrl?: string
  mapUrl?: string
  mapEmbedUrl?: string
  mapCoordinates?: string
  categories: BusinessCategoryConfig[]
}

export const BUSINESS_CONFIG: BusinessConfig = {
  name: 'PLACEHOLDER BUSINESS NAME',
  nameUrdu: 'پلیس ہولڈر کاروبار کا نام',
  shortName: 'PLACEHOLDER DEALERS',
  shortNameUrdu: 'پلیس ہولڈر ڈیلرز',
  heroHeadlineEn: 'PLACEHOLDER HEADLINE: Heavy machinery on clear monthly payments',
  heroHeadlineUr: 'پلیس ہولڈر سرخی: آسان ماہانہ قسطوں پر بھاری مشینری',
  heroSubtitleEn:
    'PLACEHOLDER SUBTITLE: Agree a clear down payment and monthly schedule in person before you sign.',
  heroSubtitleUr:
    'پلیس ہولڈر تفصیل: معاہدے سے پہلے ایڈوانس اور ماہانہ قسط کا واضح حساب طے کریں۔',
  phone: '+92 000 0000000',
  whatsapp: '920000000000',
  addressEn: 'PLACEHOLDER ADDRESS: Plot 00, Main Industrial Road',
  addressUr: 'پلیس ہولڈر پتہ: پلاٹ 00، مین انڈسٹریل روڈ',
  cityEn: 'PLACEHOLDER CITY',
  cityUr: 'پلیس ہولڈر شہر',
  openingHoursEn: 'PLACEHOLDER HOURS: Mon – Sat, 9:00 AM – 6:00 PM',
  openingHoursUr: 'پلیس ہولڈر اوقات: پیر تا ہفتہ، صبح 9 سے شام 6 بجے',
  seoTitle: 'PLACEHOLDER BUSINESS NAME — Heavy Machinery on Monthly Payments',
  seoDescription:
    'PLACEHOLDER DESCRIPTION: Heavy machinery dealership offering excavators, loaders, rollers, dump trucks, forklifts, and cranes on monthly installments.',
  yardImageUrl: dealershipYardPhoto,
  mapUrl: 'https://goo.gl/maps/WaJ1EioKKeURZ56E6?g_st=awb',
  mapEmbedUrl: 'https://maps.google.com/maps?q=34.489387,71.901321&z=15&output=embed',
  mapCoordinates: '34.489387, 71.901321',
  categories: [
    { id: 'excavator', en: 'Excavators', ur: 'ایکسکیویٹر' },
    { id: 'loader', en: 'Loaders', ur: 'لوڈر' },
    { id: 'roller', en: 'Rollers', ur: 'رولر' },
    { id: 'dump-truck', en: 'Dump Trucks', ur: 'ڈمپر ٹرک' },
    { id: 'forklift', en: 'Forklifts', ur: 'فورک لفٹ' },
    { id: 'crane', en: 'Cranes', ur: 'کرین' },
  ],
}

let warnedPlaceholders = false

export function warnIfPlaceholdersInDev() {
  if (!import.meta.env.DEV || warnedPlaceholders) return
  warnedPlaceholders = true

  const placeholders: string[] = []
  if (BUSINESS_CONFIG.name.includes('PLACEHOLDER')) placeholders.push('name')
  if (BUSINESS_CONFIG.phone.includes('000 0000000')) placeholders.push('phone')
  if (BUSINESS_CONFIG.whatsapp.includes('920000000000')) placeholders.push('whatsapp')
  if (BUSINESS_CONFIG.addressEn.includes('PLACEHOLDER')) placeholders.push('address')
  if (BUSINESS_CONFIG.cityEn.includes('PLACEHOLDER')) placeholders.push('city')
  if (BUSINESS_CONFIG.openingHoursEn.includes('PLACEHOLDER')) placeholders.push('openingHours')
  if (BUSINESS_CONFIG.heroHeadlineEn.includes('PLACEHOLDER')) placeholders.push('heroHeadline')
  if (BUSINESS_CONFIG.heroSubtitleEn.includes('PLACEHOLDER')) placeholders.push('heroSubtitle')

  if (placeholders.length > 0) {
    console.warn(
      `[business.ts] Placeholder business values still in use: ${placeholders.join(', ')}. Replace these in src/config/business.ts before launch.`
    )
  }
}

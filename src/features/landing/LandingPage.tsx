import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Phone, MessageSquare, LogIn, Wrench, Truck, HardHat,
  Construction, Forklift, MapPin, Clock, ImageIcon, Navigation,
} from 'lucide-react'
import { BUSINESS_CONFIG, warnIfPlaceholdersInDev } from '@/config/business'
import { generatePlan } from '@/lib/installments'
import { formatMoney } from '@/lib/money'
import { Card, Stack, Row, LinkButton, AnchorButton, Money } from '@/design/layout'
import { LanguageSwitch } from '@/design/LanguageSwitch'
import type { MachineCategory } from '@/data/types'

function categoryIcon(id: MachineCategory) {
  switch (id) {
    case 'excavator':
    case 'backhoe':
      return <Construction size={20} className="text-[var(--brand-text)] shrink-0" aria-hidden="true" />
    case 'loader':
      return <HardHat size={20} className="text-[var(--brand-text)] shrink-0" aria-hidden="true" />
    case 'dump-truck':
      return <Truck size={20} className="text-[var(--brand-text)] shrink-0" aria-hidden="true" />
    case 'forklift':
      return <Forklift size={20} className="text-[var(--brand-text)] shrink-0" aria-hidden="true" />
    default:
      return <Wrench size={20} className="text-[var(--brand-text)] shrink-0" aria-hidden="true" />
  }
}

export function LandingPage() {
  const { t, i18n } = useTranslation()
  const isUrdu = i18n.language?.startsWith('ur')

  useEffect(() => {
    warnIfPlaceholdersInDev()
    document.title = BUSINESS_CONFIG.seoTitle
  }, [])

  // Real calculation using generatePlan()
  const examplePlan = useMemo(() => {
    const sampleSale = {
      id: 'example-only',
      customerId: 'example',
      machineId: 'example',
      totalPriceRs: 15_000_000,
      downPaymentRs: 3_000_000,
      numberOfMonths: 24,
      startDate: new Date(),
      createdAt: new Date(),
      createdBy: 'example',
      status: 'active' as const,
      hasStampPaper: true,
      hasCnicCopy: true,
    }
    const installments = generatePlan(sampleSale)
    return {
      totalPriceRs: sampleSale.totalPriceRs,
      downPaymentRs: sampleSale.downPaymentRs,
      numberOfMonths: sampleSale.numberOfMonths,
      monthlyRs: installments[0]?.amountDue ?? 0,
    }
  }, [])

  const steps = t('landing.steps', { returnObjects: true }) as Array<{
    num: string
    title: string
    desc: string
  }>

  const businessName = isUrdu ? BUSINESS_CONFIG.nameUrdu : BUSINESS_CONFIG.name
  const heroHeadline = isUrdu ? BUSINESS_CONFIG.heroHeadlineUr : BUSINESS_CONFIG.heroHeadlineEn
  const heroSubtitle = isUrdu ? BUSINESS_CONFIG.heroSubtitleUr : BUSINESS_CONFIG.heroSubtitleEn
  const address = isUrdu ? BUSINESS_CONFIG.addressUr : BUSINESS_CONFIG.addressEn
  const city = isUrdu ? BUSINESS_CONFIG.cityUr : BUSINESS_CONFIG.cityEn
  const hours = isUrdu ? BUSINESS_CONFIG.openingHoursUr : BUSINESS_CONFIG.openingHoursEn

  const telHref = `tel:${BUSINESS_CONFIG.phone.replace(/\s+/g, '')}`
  const waHref = `https://wa.me/${BUSINESS_CONFIG.whatsapp}`

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Sticky 72px Header */}
      <header className="sticky top-0 z-30 h-[72px] bg-[var(--surface)] border-b border-[var(--line)]">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--brand)] text-white shrink-0">
              <Wrench size={22} aria-hidden="true" />
            </div>
            <span className="text-[16px] sm:text-[18px] font-bold text-[var(--ink)] truncate" dir="auto">
              {businessName}
            </span>
          </div>

          <Row gap={8} className="shrink-0">
            <LanguageSwitch />
            <LinkButton
              to="/login"
              variant="outline"
              size="sm"
              leftIcon={<LogIn size={18} />}
            >
              {t('landing.staffLogin')}
            </LinkButton>
          </Row>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section (White surface, no gradient blob) */}
        <section className="bg-[var(--surface)] border-b border-[var(--line)]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">
            <Stack gap={24}>
              <Stack gap={16}>
                <h1 className="text-[28px] sm:text-[34px] lg:text-[42px] font-bold leading-tight tracking-tight text-[var(--ink)]">
                  {heroHeadline}
                </h1>
                <p className="text-[17px] lg:text-[18px] text-[var(--ink-soft)] leading-relaxed">
                  {heroSubtitle}
                </p>
              </Stack>

              <Row gap={12} wrap>
                <AnchorButton
                  href={telHref}
                  variant="primary"
                  size="lg"
                  leftIcon={<Phone size={22} />}
                >
                  {t('landing.callUs')}
                </AnchorButton>
                <AnchorButton
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  size="lg"
                  leftIcon={<MessageSquare size={22} />}
                >
                  {t('landing.whatsappUs')}
                </AnchorButton>
              </Row>

              <div>
                <LinkButton
                  to="/login"
                  variant="quiet"
                  size="sm"
                  leftIcon={<LogIn size={18} />}
                >
                  {t('landing.staffLogin')}
                </LinkButton>
              </div>
            </Stack>

            {/* Dealership Yard Visual */}
            {BUSINESS_CONFIG.yardImageUrl ? (
              <div className="overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface-soft)] aspect-[4/3] [box-shadow:var(--shadow-card)]">
                <img
                  src={BUSINESS_CONFIG.yardImageUrl}
                  alt={t('landing.photoAlt')}
                  width={1024}
                  height={768}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  className="w-full h-full object-cover block"
                />
              </div>
            ) : (
              <div className="rounded-[24px] border border-[var(--line)] bg-[var(--surface-soft)] min-h-[260px] lg:min-h-[360px] p-8 flex flex-col items-center justify-center text-center gap-4">
                <div className="h-20 w-20 rounded-full bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-soft)]">
                  <ImageIcon size={36} strokeWidth={1.75} aria-hidden="true" />
                </div>
                <p className="text-[16px] font-medium text-[var(--ink-soft)] max-w-xs">
                  {t('landing.photoPlaceholder')}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* What we sell */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-6">
          <h2 className="text-[22px] lg:text-[28px] font-bold text-[var(--ink)]">
            {t('landing.whatWeSell')}
          </h2>
          <div className="flex flex-wrap gap-3">
            {BUSINESS_CONFIG.categories.map(cat => (
              <div
                key={cat.id}
                className="inline-flex items-center gap-2.5 min-h-[48px] px-5 py-2.5 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[16px] font-semibold text-[var(--ink)] [box-shadow:var(--shadow-card)]"
              >
                {categoryIcon(cat.id)}
                <span>{isUrdu ? cat.ur : cat.en}</span>
              </div>
            ))}
          </div>
        </section>

        {/* How buying on installments works (dark --night band) */}
        <section className="night-panel-gradient py-14 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-start">
            <Stack gap={24}>
              <div>
                <h2 className="text-[24px] lg:text-[32px] font-bold text-[var(--on-night)] leading-tight">
                  {t('landing.howItWorksTitle')}
                </h2>
                <p className="text-[16px] text-[var(--on-night-soft)] mt-2">
                  {t('landing.howItWorksSubtitle')}
                </p>
              </div>

              <ol className="space-y-4">
                {steps.map(step => (
                  <li
                    key={step.num}
                    className="flex items-start gap-4 rounded-[18px] bg-[var(--night-panel)] p-5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-white text-[17px] font-bold tabular-nums">
                      {step.num}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[18px] font-semibold text-[var(--on-night)]">
                        {step.title}
                      </h3>
                      <p className="text-[15px] text-[var(--on-night-soft)] mt-1">
                        {step.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Stack>

            {/* Example Calculation Card computed via real generatePlan() */}
            <div className="rounded-[24px] bg-[var(--night-panel)] border border-[var(--night-line)] p-6 lg:p-8 space-y-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3 className="text-[20px] font-bold text-[var(--on-night)]">
                  {t('landing.exampleTitle')}
                </h3>
                <span className="inline-flex items-center h-8 px-3.5 rounded-full bg-white/10 text-[var(--on-night)] text-[14px] font-semibold">
                  {t('landing.exampleBadge')}
                </span>
              </div>

              <div className="rounded-[18px] bg-[var(--night)] p-5 text-center space-y-1">
                <p className="text-[14px] text-[var(--on-night-soft)]">
                  {t('landing.exampleMonthly')}
                </p>
                <Money
                  amount={examplePlan.monthlyRs}
                  size="xl"
                  align="center"
                  className="text-[var(--on-night-brand)]"
                />
              </div>

              <div className="space-y-3 text-[16px]">
                <div className="flex justify-between gap-3 py-2 border-b border-[var(--night-line)]">
                  <span className="text-[var(--on-night-soft)]">{t('landing.examplePrice')}</span>
                  <span className="font-bold text-[var(--on-night)] tabular-nums" dir="ltr">
                    {formatMoney(examplePlan.totalPriceRs)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2 border-b border-[var(--night-line)]">
                  <span className="text-[var(--on-night-soft)]">{t('landing.exampleDown')}</span>
                  <span className="font-bold text-[var(--on-night)] tabular-nums" dir="ltr">
                    {formatMoney(examplePlan.downPaymentRs)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <span className="text-[var(--on-night-soft)]">{t('landing.exampleMonths')}</span>
                  <span className="font-bold text-[var(--on-night)] tabular-nums">
                    {examplePlan.numberOfMonths}
                  </span>
                </div>
              </div>

              <p className="text-[14px] text-[var(--on-night-soft)]">
                {t('landing.exampleNote')}
              </p>
            </div>
          </div>
        </section>

        {/* Visit or call us */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-6">
          <h2 className="text-[22px] lg:text-[28px] font-bold text-[var(--ink)]">
            {t('landing.visitTitle')}
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <Card className="space-y-5">
              <div className="flex items-start gap-3">
                <MapPin size={22} className="text-[var(--brand-text)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-[14px] font-semibold text-[var(--ink-soft)]">{t('landing.addressLabel')}</p>
                  <p className="text-[17px] font-semibold text-[var(--ink)]">{address}, {city}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone size={22} className="text-[var(--brand-text)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-[14px] font-semibold text-[var(--ink-soft)]">{t('landing.phoneLabel')}</p>
                  <a href={telHref} className="text-[17px] font-semibold text-[var(--ink)] hover:underline" dir="ltr">
                    {BUSINESS_CONFIG.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock size={22} className="text-[var(--brand-text)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-[14px] font-semibold text-[var(--ink-soft)]">{t('landing.hoursLabel')}</p>
                  <p className="text-[17px] font-semibold text-[var(--ink)]">{hours}</p>
                </div>
              </div>

              <Row gap={12} wrap className="pt-2">
                <AnchorButton href={telHref} variant="primary" size="md" leftIcon={<Phone size={18} />}>
                  {t('landing.callUs')}
                </AnchorButton>
                <AnchorButton
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  size="md"
                  leftIcon={<MessageSquare size={18} />}
                >
                  {t('landing.whatsappUs')}
                </AnchorButton>
                {BUSINESS_CONFIG.mapUrl && (
                  <AnchorButton
                    href={BUSINESS_CONFIG.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="md"
                    leftIcon={<Navigation size={18} />}
                  >
                    {t('landing.openMaps')}
                  </AnchorButton>
                )}
              </Row>
            </Card>

            {/* Location Map */}
            {BUSINESS_CONFIG.mapEmbedUrl ? (
              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface)] overflow-hidden min-h-[280px] flex flex-col [box-shadow:var(--shadow-card)]">
                <iframe
                  src={BUSINESS_CONFIG.mapEmbedUrl}
                  title={t('landing.mapTitle')}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="w-full flex-1 min-h-[240px] border-0 bg-[var(--surface-soft)]"
                />
                {BUSINESS_CONFIG.mapUrl && (
                  <div className="px-4 py-3 border-t border-[var(--line)] bg-[var(--surface)] flex items-center justify-between gap-3 flex-wrap">
                    {BUSINESS_CONFIG.mapCoordinates && (
                      <span className="text-[14px] font-medium text-[var(--ink-soft)] tabular-nums" dir="ltr">
                        {BUSINESS_CONFIG.mapCoordinates}
                      </span>
                    )}
                    <AnchorButton
                      href={BUSINESS_CONFIG.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="quiet"
                      size="sm"
                      leftIcon={<Navigation size={18} />}
                    >
                      {t('landing.openMaps')}
                    </AnchorButton>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-soft)] min-h-[240px] p-6 flex flex-col items-center justify-center text-center gap-3">
                <div className="h-14 w-14 rounded-full bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-soft)]">
                  <MapPin size={28} aria-hidden="true" />
                </div>
                <p className="text-[15px] font-medium text-[var(--ink-soft)] max-w-xs">
                  {t('landing.mapPlaceholder')}
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Simple Footer: business name, phone, Staff login link only */}
      <footer className="bg-[var(--surface)] border-t border-[var(--line)] py-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-start">
            <p className="text-[16px] font-bold text-[var(--ink)]">{businessName}</p>
            <p className="text-[15px] text-[var(--ink-soft)]" dir="ltr">{BUSINESS_CONFIG.phone}</p>
          </div>
          <LinkButton to="/login" variant="quiet" size="sm" leftIcon={<LogIn size={18} />}>
            {t('landing.staffLogin')}
          </LinkButton>
        </div>
      </footer>
    </div>
  )
}

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Wallet, MessageSquare, Plus, Trash2, ArrowRight, Sun, Moon, Monitor,
  CheckCircle2, Clock, AlertCircle, Users, Banknote,
} from 'lucide-react'
import {
  Page, PageHeader, Section, Card, Stack, Row, Button, StatusChip,
  Money, SegmentedControl, DataRow,
} from '@/design/layout'
import {
  Input, Select, Slider, Switch, Progress, Avatar, ResponsiveModal, EmptyState,
} from '@/design/primitives'
import { LanguageSwitch } from '@/design/LanguageSwitch'
import { applyTheme, getStoredTheme, type ThemeMode } from '@/design/theme'

export function DesignPage() {
  const { t } = useTranslation()
  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme())
  const [segment, setSegment] = useState<'late' | 'today' | 'soon'>('late')
  const [expanded, setExpanded] = useState(false)
  const [months, setMonths] = useState([24])
  const [switchVal, setSwitchVal] = useState(true)
  const [selectVal, setSelectVal] = useState('cash')
  const [modalOpen, setModalOpen] = useState(false)

  function handleTheme(next: ThemeMode) {
    setTheme(next)
    applyTheme(next)
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)]">
      <Page bottomPad="public">
        <PageHeader
          title={t('design.title')}
          subtitle={t('design.subtitle')}
          backTo="/"
          backLabel={t('common.back')}
          action={
            <Row gap={8} wrap>
              <LanguageSwitch />
              <Button
                variant={theme === 'light' ? 'primary' : 'secondary'}
                size="sm"
                leftIcon={<Sun size={18} />}
                onClick={() => handleTheme('light')}
              >
                {t('settings.themeLight')}
              </Button>
              <Button
                variant={theme === 'dark' ? 'primary' : 'secondary'}
                size="sm"
                leftIcon={<Moon size={18} />}
                onClick={() => handleTheme('dark')}
              >
                {t('settings.themeDark')}
              </Button>
              <Button
                variant={theme === 'system' ? 'primary' : 'secondary'}
                size="sm"
                leftIcon={<Monitor size={18} />}
                onClick={() => handleTheme('system')}
              >
                {t('settings.themeSystem')}
              </Button>
            </Row>
          }
        />

        {/* Typography & Colors */}
        <Section title="Colors & Dark Summary Panel">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { name: 'Page (--bg)', bg: 'bg-[var(--bg)]', fg: 'text-[var(--ink)]' },
              { name: 'Surface (--surface)', bg: 'bg-[var(--surface)]', fg: 'text-[var(--ink)]' },
              { name: 'Soft (--surface-soft)', bg: 'bg-[var(--surface-soft)]', fg: 'text-[var(--ink)]' },
              { name: 'Brand (--brand)', bg: 'bg-[var(--brand)]', fg: 'text-white' },
              { name: 'Brand Tint', bg: 'bg-[var(--brand-tint)]', fg: 'text-[var(--brand-text)]' },
              { name: 'Accent (--accent)', bg: 'bg-[var(--accent)]', fg: 'text-white' },
              { name: 'Warn Tint', bg: 'bg-[var(--warn-bg)]', fg: 'text-[var(--warn-text)]' },
              { name: 'Danger Tint', bg: 'bg-[var(--danger-bg)]', fg: 'text-[var(--danger-text)]' },
            ].map(swatch => (
              <div
                key={swatch.name}
                className={`${swatch.bg} ${swatch.fg} border border-[var(--line)] rounded-[16px] p-4 font-semibold text-[14px]`}
              >
                {swatch.name}
              </div>
            ))}
          </div>

          <div className="night-panel-gradient rounded-[28px] p-6 lg:p-8 space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2">
                <Row gap={8}>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/10 text-[var(--on-night)]">
                    <Banknote size={18} />
                  </span>
                  <span className="text-[14px] text-[var(--on-night-soft)]">{t('dashboard.moneyToReceive')}</span>
                </Row>
                <div>
                  <Money amount={4_250_000} size="kpi" compact align="start" className="text-[var(--on-night)]" />
                </div>
                <p className="text-[14px] text-[var(--on-night-soft)]">Rs 4,250,000</p>
              </div>

              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2">
                <Row gap={8}>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--brand)]/25 text-[var(--on-night-brand)]">
                    <CheckCircle2 size={18} />
                  </span>
                  <span className="text-[14px] text-[var(--on-night-soft)]">{t('dashboard.moneyReceived')}</span>
                </Row>
                <div>
                  <Money amount={1_850_000} size="kpi" compact align="start" className="text-[var(--on-night-brand)]" />
                </div>
                <p className="text-[14px] text-[var(--on-night-soft)]">Rs 1,850,000</p>
              </div>

              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2">
                <Row gap={8}>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--on-night-danger-bg)] text-[var(--on-night-danger)]">
                    <AlertCircle size={18} />
                  </span>
                  <span className="text-[14px] text-[var(--on-night-soft)]">{t('dashboard.lateMoney')}</span>
                </Row>
                <div>
                  <Money amount={2_650_000} size="kpi" compact align="start" className="text-[var(--on-night-danger)]" />
                </div>
                <p className="text-[14px] text-[var(--on-night-soft)]">Rs 2,650,000</p>
              </div>

              <div className="rounded-[16px] bg-[var(--night-panel)] p-4 sm:p-5 space-y-2">
                <Row gap={8}>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-white/10 text-[var(--on-night)]">
                    <Users size={18} />
                  </span>
                  <span className="text-[14px] text-[var(--on-night-soft)]">{t('dashboard.customersCount')}</span>
                </Row>
                <p className="text-[26px] sm:text-[30px] xl:text-[40px] font-bold leading-none text-[var(--on-night)] tabular-nums">
                  25
                </p>
                <p className="text-[14px] text-[var(--on-night-soft)]">{t('dashboard.activeAccounts')}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Progress value={44} className="bg-[var(--night-panel)] flex-1" ariaLabel="Collection progress" />
              <span className="text-[15px] font-bold text-[var(--on-night)] tabular-nums shrink-0">44%</span>
            </div>
          </div>
        </Section>

        {/* Buttons & Status Chips */}
        <Section title="Buttons & Status Chips">
          <Card>
            <Stack gap={16}>
              <Row gap={12} wrap>
                <Button variant="primary" size="lg" leftIcon={<Plus size={20} />}>
                  {t('app.nav.newSale')}
                </Button>
                <Button variant="secondary" size="md" leftIcon={<MessageSquare size={18} />}>
                  {t('actions.remind')}
                </Button>
                <Button variant="quiet" size="sm" rightIcon={<ArrowRight size={18} className="rtl:rotate-180" />}>
                  {t('common.view')}
                </Button>
                <Button variant="danger" size="md" leftIcon={<Trash2 size={18} />}>
                  {t('common.cancel')}
                </Button>
              </Row>

              <Row gap={12} wrap>
                <StatusChip variant="paid" label={t('status.paid')} />
                <StatusChip variant="dueSoon" label={t('status.dueSoon')} />
                <StatusChip variant="late" label={t('status.late')} />
                <StatusChip variant="due" label={t('status.due')} />
                <StatusChip variant="accent" label={t('status.active')} />
                <StatusChip variant="neutral" label={t('status.sold')} />
              </Row>
            </Stack>
          </Card>
        </Section>

        {/* SegmentedControl & DataRow */}
        <Section title="SegmentedControl & DataRow">
          <SegmentedControl
            value={segment}
            onChange={setSegment}
            tone="brand"
            options={[
              { value: 'late', label: t('dashboard.tabLate'), count: 6, icon: <AlertCircle size={18} /> },
              { value: 'today', label: t('dashboard.tabDueToday'), count: 4, icon: <Clock size={18} /> },
              { value: 'soon', label: t('dashboard.tabDueSoon'), count: 5, icon: <CheckCircle2 size={18} /> },
            ]}
          />

          <div className="@container">
            <div className="space-y-3 @[800px]:space-y-0 @[800px]:rounded-[20px] @[800px]:border @[800px]:border-[var(--line)] @[800px]:bg-[var(--surface)] @[800px]:overflow-hidden @[800px]:[box-shadow:var(--shadow-card)]">
            <DataRow
              avatar={<Avatar name="Chaudhry Muhammad Aslam Khan Niazi Jr" size="48" />}
              title="Chaudhry Muhammad Aslam Khan Niazi Jr"
              subtitle="Caterpillar 320D · 2 payments late"
              status={<StatusChip variant="late" label="45 days" />}
              amount={18_000_000}
              amountLabel="14 Nov"
              expanded={expanded}
              onRowClick={() => setExpanded(v => !v)}
              actions={
                <>
                  <Button variant="secondary" size="sm" leftIcon={<MessageSquare size={18} />}>
                    {t('actions.remind')}
                  </Button>
                  <Button variant="primary" size="sm" leftIcon={<Wallet size={18} />}>
                    {t('actions.receivePayment')}
                  </Button>
                </>
              }
              expandedContent={
                <p className="text-[14px] text-[var(--ink-soft)]">
                  Installment #4 (Rs 9,000,000) · Installment #5 (Rs 9,000,000)
                </p>
              }
            />
            <DataRow
              avatar={<Avatar name="Muhammad Tariq" size="48" />}
              title="Muhammad Tariq"
              subtitle="Komatsu PC200-8 · Payment #8"
              status={<StatusChip variant="dueSoon" label={t('status.dueSoon')} />}
              amount={500_000}
              amountLabel="11 Dec"
              actions={
                <>
                  <Button variant="secondary" size="sm" leftIcon={<MessageSquare size={18} />}>
                    {t('actions.remind')}
                  </Button>
                  <Button variant="primary" size="sm" leftIcon={<Wallet size={18} />}>
                    {t('actions.receivePayment')}
                  </Button>
                </>
              }
            />
            </div>
          </div>
        </Section>

        {/* Form Controls */}
        <Section title="Form Controls & Sheet">
          <Card>
            <Stack gap={16}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label={t('customers.fullName')}
                  placeholder={t('customers.fullNamePlaceholder')}
                  hint="Labels always sit above fields"
                />
                <Input
                  label={t('customers.phone')}
                  placeholder={t('customers.phonePlaceholder')}
                  error={t('customers.validation.phoneReq')}
                  inputMode="tel"
                />
              </div>
              <Select
                label={t('collectPayment.methodLabel')}
                value={selectVal}
                onValueChange={setSelectVal}
                options={[
                  { value: 'cash', label: t('collectPayment.methods.cash') },
                  { value: 'bank-transfer', label: t('collectPayment.methods.bank-transfer') },
                  { value: 'cheque', label: t('collectPayment.methods.cheque') },
                ]}
              />
              <Slider
                label={t('newSale.monthsLabel')}
                value={months}
                onValueChange={setMonths}
                min={6}
                max={36}
                ticks={[6, 12, 18, 24, 36]}
              />
              <Switch
                checked={switchVal}
                onCheckedChange={setSwitchVal}
                label="WhatsApp reminders"
                description="Send 2 days before due date"
              />
              <div>
                <Button variant="secondary" onClick={() => setModalOpen(true)} leftIcon={<Wallet size={18} />}>
                  Open Responsive Modal
                </Button>
              </div>
            </Stack>
          </Card>

          <EmptyState
            icon={<Users size={28} />}
            title={t('customers.emptyTitle')}
            description={t('customers.emptyDesc')}
            action={
              <Button leftIcon={<Plus size={20} />}>
                {t('app.topBar.addCustomer')}
              </Button>
            }
          />
        </Section>

        <ResponsiveModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          title={t('collectPayment.title')}
          description="Muhammad Tariq · Rs 500,000"
          closeLabel={t('common.close')}
        >
          <Stack gap={16}>
            <p className="text-[16px] text-[var(--ink)]">
              {t('collectPayment.confirmPrompt', { amount: 'Rs 500,000', customer: 'Muhammad Tariq' })}
            </p>
            <Row gap={12}>
              <Button variant="secondary" className="flex-1" onClick={() => setModalOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button variant="primary" className="flex-1" onClick={() => setModalOpen(false)}>
                {t('collectPayment.yesSave')}
              </Button>
            </Row>
          </Stack>
        </ResponsiveModal>
      </Page>
    </div>
  )
}

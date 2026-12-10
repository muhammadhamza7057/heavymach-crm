import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Moon, Sun, Monitor, Check } from 'lucide-react'
import { settingsRepo } from '@/data/repositories/mock'
import { Page, PageHeader, Card, Stack, Row, Button } from '@/design/layout'
import { Input, showToast } from '@/design/primitives'
import { LanguageSwitch } from '@/design/LanguageSwitch'
import { applyTheme, getStoredTheme, type ThemeMode } from '@/design/theme'
import type { Settings } from '@/data/types'

export function SettingsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsRepo.get(),
  })

  const [theme, setTheme] = useState<ThemeMode>(() => getStoredTheme())
  const [shopName, setShopName] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [daysBefore, setDaysBefore] = useState('2')
  const [overdueRepeatDays, setOverdueRepeatDays] = useState('3')

  useEffect(() => {
    if (settings) {
      setShopName(settings.shopName)
      setWhatsappNumber(settings.whatsappNumber)
      setDaysBefore(String(settings.daysBefore))
      setOverdueRepeatDays(String(settings.overdueRepeatDays))
    }
  }, [settings])

  const mutation = useMutation({
    mutationFn: (data: Partial<Settings>) => settingsRepo.update(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] })
      showToast(t('settings.savedToast'), 'success')
    },
  })

  function handleTheme(val: ThemeMode) {
    setTheme(val)
    applyTheme(val)
  }

  function handleSaveShopAndReminders(e: React.FormEvent) {
    e.preventDefault()
    mutation.mutate({
      shopName: shopName.trim() || 'HeavyMach Dealers',
      whatsappNumber: whatsappNumber.trim(),
      daysBefore: Math.max(0, Number(daysBefore) || 2),
      overdueRepeatDays: Math.max(1, Number(overdueRepeatDays) || 3),
    })
  }

  return (
    <Page maxWidth="narrow" bottomPad="app">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <Stack gap={24}>
        {/* Appearance */}
        <Card className="space-y-4">
          <h2 className="text-[20px] font-semibold text-[var(--ink)]">{t('settings.appearance')}</h2>
          <Row gap={12} wrap>
            <Button
              variant={theme === 'system' ? 'primary' : 'secondary'}
              size="md"
              leftIcon={<Monitor size={18} />}
              onClick={() => handleTheme('system')}
            >
              {t('settings.themeSystem')}
            </Button>
            <Button
              variant={theme === 'light' ? 'primary' : 'secondary'}
              size="md"
              leftIcon={<Sun size={18} />}
              onClick={() => handleTheme('light')}
            >
              {t('settings.themeLight')}
            </Button>
            <Button
              variant={theme === 'dark' ? 'primary' : 'secondary'}
              size="md"
              leftIcon={<Moon size={18} />}
              onClick={() => handleTheme('dark')}
            >
              {t('settings.themeDark')}
            </Button>
          </Row>
        </Card>

        {/* Language */}
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">{t('settings.languageTitle')}</h2>
            <p className="text-[15px] text-[var(--ink-soft)] mt-0.5">{t('settings.languageDesc')}</p>
          </div>
          <LanguageSwitch />
        </Card>

        {/* Shop & Reminders */}
        {settings && (
          <form onSubmit={handleSaveShopAndReminders} className="space-y-6">
            <Card className="space-y-4">
              <h2 className="text-[20px] font-semibold text-[var(--ink)]">{t('settings.shopTitle')}</h2>
              <Input
                label={t('settings.shopName')}
                value={shopName}
                onChange={e => setShopName(e.target.value)}
                dir="auto"
              />
              <Input
                label={t('settings.whatsappNumber')}
                value={whatsappNumber}
                onChange={e => setWhatsappNumber(e.target.value)}
                type="tel"
                inputMode="tel"
              />
            </Card>

            <Card className="space-y-4">
              <h2 className="text-[20px] font-semibold text-[var(--ink)]">{t('settings.remindersTitle')}</h2>
              <Input
                label={t('settings.daysBefore')}
                type="number"
                inputMode="numeric"
                value={daysBefore}
                onChange={e => setDaysBefore(e.target.value)}
              />
              <Input
                label={t('settings.overdueRepeatDays')}
                type="number"
                inputMode="numeric"
                value={overdueRepeatDays}
                onChange={e => setOverdueRepeatDays(e.target.value)}
                hint={t('settings.overdueRepeatHint')}
              />
            </Card>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              loading={mutation.isPending}
              leftIcon={<Check size={20} />}
            >
              {t('settings.saveSettings')}
            </Button>
          </form>
        )}
      </Stack>
    </Page>
  )
}

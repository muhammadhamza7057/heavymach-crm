import { useTranslation } from 'react-i18next'
import { Languages } from 'lucide-react'
import { Button } from './layout'

export function LanguageSwitch({ className }: { className?: string }) {
  const { i18n, t } = useTranslation()
  const isUrdu = i18n.language?.startsWith('ur')

  function toggle() {
    const next = isUrdu ? 'en' : 'ur'
    i18n.changeLanguage(next)
  }

  const targetLabel = isUrdu ? t('app.language.switchToEnglish') : t('app.language.switchToUrdu')

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={toggle}
      leftIcon={<Languages size={18} />}
      className={className}
    >
      {targetLabel}
    </Button>
  )
}

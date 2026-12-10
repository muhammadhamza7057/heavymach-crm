import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from '@/locales/en.json'
import ur from '@/locales/ur.json'

export type AppLanguage = 'en' | 'ur'

export function syncHtmlLanguage(lang: string) {
  const normalized: AppLanguage = lang.startsWith('ur') ? 'ur' : 'en'
  document.documentElement.lang = normalized
  document.documentElement.dir = normalized === 'ur' ? 'rtl' : 'ltr'
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ur: { translation: ur },
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'ur'],
    detection: {
      order: ['localStorage', 'querystring'],
      lookupLocalStorage: 'hm_lang',
      lookupQuerystring: 'lang',
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
  })

syncHtmlLanguage(i18n.language || 'en')
i18n.on('languageChanged', syncHtmlLanguage)

export default i18n

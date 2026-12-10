export type ThemeMode = 'system' | 'light' | 'dark'

const THEME_STORAGE_KEY = 'hm_theme'

export function getStoredTheme(): ThemeMode {
  const stored = localStorage.getItem(THEME_STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return 'system'
}

export function applyTheme(mode: ThemeMode) {
  if (mode === 'system') {
    localStorage.removeItem(THEME_STORAGE_KEY)
    document.documentElement.removeAttribute('data-theme')
  } else {
    localStorage.setItem(THEME_STORAGE_KEY, mode)
    document.documentElement.setAttribute('data-theme', mode)
  }
}

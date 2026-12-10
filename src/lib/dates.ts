import { format } from 'date-fns'

export function formatDateShort(date: Date | string, lang: string): string {
  const d = new Date(date)
  if (lang.startsWith('ur')) {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      day: 'numeric',
      month: 'short',
    }).format(d)
  }
  return format(d, 'dd MMM')
}

export function formatDateMedium(date: Date | string, lang: string): string {
  const d = new Date(date)
  if (lang.startsWith('ur')) {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d)
  }
  return format(d, 'dd MMM yyyy')
}

export function formatDateLong(date: Date | string, lang: string): string {
  const d = new Date(date)
  if (lang.startsWith('ur')) {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      day: 'numeric',
      month: 'long',
    }).format(d)
  }
  return format(d, 'd MMMM')
}

export function formatDateWeekday(date: Date | string, lang: string): string {
  const d = new Date(date)
  if (lang.startsWith('ur')) {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d)
  }
  return format(d, 'EEEE, dd MMMM yyyy')
}

export function formatMonthYear(date: Date | string, lang: string): string {
  const d = new Date(date)
  if (lang.startsWith('ur')) {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      month: 'long',
      year: 'numeric',
    }).format(d)
  }
  return format(d, 'MMMM yyyy')
}

export function formatDateTime(date: Date | string, lang: string): string {
  const d = new Date(date)
  if (lang.startsWith('ur')) {
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d)
  }
  return format(d, 'dd MMM yyyy, HH:mm')
}

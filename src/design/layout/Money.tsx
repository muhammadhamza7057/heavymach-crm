import { cn } from '../utils'
import { formatMoneyCompact } from '@/lib/money'

interface MoneyProps {
  amount: number
  className?: string
  prefixClassName?: string
  size?: 'sm' | 'md' | 'row' | 'lg' | 'xl' | 'kpi'
  compact?: boolean
  align?: 'start' | 'end' | 'center'
}

const SIZE_CLASSES: Record<NonNullable<MoneyProps['size']>, string> = {
  sm: 'text-[15px]',
  md: 'text-[17px]',
  row: 'text-[20px] lg:text-[18px]',
  lg: 'text-[24px]',
  xl: 'text-[30px] lg:text-[36px]',
  kpi: 'text-[26px] sm:text-[30px] xl:text-[40px] leading-none',
}

const ALIGN_CLASSES: Record<NonNullable<MoneyProps['align']>, string> = {
  start: 'text-start',
  end: 'text-end',
  center: 'text-center',
}

export function Money({
  amount,
  className,
  prefixClassName,
  size = 'md',
  compact = false,
  align = 'end',
}: MoneyProps) {
  const formattedNumber = compact
    ? formatMoneyCompact(amount).replace(/^Rs\s*/, '')
    : Math.round(amount).toLocaleString('en-PK')

  return (
    <span
      dir="ltr"
      className={cn(
        'inline-block tabular-nums font-bold whitespace-nowrap',
        SIZE_CLASSES[size],
        ALIGN_CLASSES[align],
        className
      )}
    >
      <span className={cn('font-medium me-1 text-[max(14px,0.78em)]', prefixClassName)}>
        Rs
      </span>
      <span>{formattedNumber}</span>
    </span>
  )
}

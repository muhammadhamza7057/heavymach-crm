import type { ReactNode } from 'react'
import { CheckCircle2, Clock, AlertCircle, Calendar, Info } from 'lucide-react'
import { cn } from '../utils'

export type ChipVariant = 'paid' | 'due' | 'dueSoon' | 'warn' | 'overdue' | 'late' | 'neutral' | 'accent'

interface StatusChipProps {
  variant: ChipVariant
  label: string
  icon?: ReactNode
  className?: string
}

const CHIP_STYLES: Record<ChipVariant, string> = {
  paid: 'bg-[var(--brand-tint)] text-[var(--brand-text)]',
  due: 'bg-[var(--surface-soft)] text-[var(--ink-soft)] border border-[var(--line)]',
  dueSoon: 'bg-[var(--warn-bg)] text-[var(--warn-text)]',
  warn: 'bg-[var(--warn-bg)] text-[var(--warn-text)]',
  overdue: 'bg-[var(--danger-bg)] text-[var(--danger-text)]',
  late: 'bg-[var(--danger-bg)] text-[var(--danger-text)]',
  neutral: 'bg-[var(--surface-soft)] text-[var(--ink-soft)] border border-[var(--line)]',
  accent: 'bg-[var(--accent-tint)] text-[var(--accent-text)]',
}

function defaultIcon(variant: ChipVariant): ReactNode {
  switch (variant) {
    case 'paid':
      return <CheckCircle2 size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
    case 'dueSoon':
    case 'warn':
      return <Clock size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
    case 'overdue':
    case 'late':
      return <AlertCircle size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
    case 'due':
      return <Calendar size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
    case 'accent':
    case 'neutral':
    default:
      return <Info size={15} strokeWidth={2} className="shrink-0" aria-hidden="true" />
  }
}

export function StatusChip({ variant, label, icon, className }: StatusChipProps) {
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[14px] font-semibold leading-none whitespace-nowrap shrink-0',
        CHIP_STYLES[variant],
        className
      )}
    >
      {icon ?? defaultIcon(variant)}
      <span>{label}</span>
    </span>
  )
}

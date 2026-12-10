import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { cn } from '../utils'

interface PageProps {
  children: ReactNode
  maxWidth?: 'default' | 'narrow' | 'wide'
  bottomPad?: 'app-fab' | 'app' | 'public'
  className?: string
}

export function Page({
  children,
  maxWidth = 'default',
  bottomPad = 'app-fab',
  className,
}: PageProps) {
  const widths = {
    default: 'max-w-[1200px]',
    narrow: 'max-w-[800px]',
    wide: 'max-w-[1280px]',
  }
  const pads = {
    'app-fab': 'pb-[calc(72px+76px+24px+env(safe-area-inset-bottom))] lg:pb-12',
    app: 'pb-[calc(72px+24px+env(safe-area-inset-bottom))] lg:pb-12',
    public: 'pb-12 lg:pb-16',
  }

  return (
    <div
      className={cn(
        'w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 space-y-6 lg:space-y-8 min-w-0',
        widths[maxWidth],
        pads[bottomPad],
        className
      )}
    >
      {children}
    </div>
  )
}

interface PageHeaderProps {
  title: string
  subtitle?: string
  action?: ReactNode
  backTo?: string
  onBack?: () => void
  backLabel?: string
  className?: string
}

export function PageHeader({
  title,
  subtitle,
  action,
  backTo,
  onBack,
  backLabel = 'Back',
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between min-w-0',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        {backTo && (
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-colors shrink-0"
          >
            <ArrowLeft size={18} className="rtl:rotate-180 shrink-0" />
            <span>{backLabel}</span>
          </Link>
        )}
        {!backTo && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-colors shrink-0"
          >
            <ArrowLeft size={18} className="rtl:rotate-180 shrink-0" />
            <span>{backLabel}</span>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] lg:text-[32px] font-bold tracking-tight leading-tight text-[var(--ink)] break-words">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-[15px] text-[var(--ink-soft)] leading-snug">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {action && (
        <div className="w-full lg:w-auto shrink-0 [&>*]:w-full lg:[&>*]:w-auto">
          {action}
        </div>
      )}
    </header>
  )
}

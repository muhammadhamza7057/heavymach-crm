import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../utils'
import { Money } from './Money'

interface DataRowProps {
  avatar: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  status?: ReactNode
  amount?: number
  amountLabel?: ReactNode
  actions?: ReactNode
  onRowClick?: () => void
  expanded?: boolean
  expandedContent?: ReactNode
  expandLabel?: string
  className?: string
}

export function DataRow({
  avatar,
  title,
  subtitle,
  status,
  amount,
  amountLabel,
  actions,
  onRowClick,
  expanded,
  expandedContent,
  expandLabel,
  className,
}: DataRowProps) {
  const isExpandable = expanded !== undefined && onRowClick !== undefined

  return (
    <div
      className={cn(
        '@container min-w-0',
        'rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-4 [box-shadow:var(--shadow-card)]',
        '@[800px]:rounded-none @[800px]:border-0 @[800px]:border-b @[800px]:border-[var(--line)] @[800px]:last:border-b-0 @[800px]:shadow-none @[800px]:p-0 @[800px]:bg-transparent',
        className
      )}
    >
      {/* Wide Desktop Grid Row (container >= 800px) */}
      <div
        className={cn(
          'hidden @[800px]:grid @[800px]:grid-cols-[48px_minmax(0,1fr)_140px_160px_auto] items-center gap-4 px-6 py-4 min-h-[72px] transition-colors',
          'hover:bg-[var(--surface-soft)]'
        )}
      >
        <div className="shrink-0">{avatar}</div>

        <div className="min-w-0">
          {isExpandable ? (
            <button
              type="button"
              onClick={onRowClick}
              aria-expanded={expanded}
              className="w-full text-start min-h-[44px] flex items-center gap-2 rounded-[10px] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[17px] font-semibold text-[var(--ink)] truncate" dir="auto">
                  {title}
                </div>
                {subtitle && (
                  <div className="text-[14px] text-[var(--ink-soft)] truncate">
                    {subtitle}
                  </div>
                )}
              </div>
              <ChevronDown
                size={18}
                className={cn(
                  'shrink-0 text-[var(--ink-soft)] transition-transform',
                  expanded && 'rotate-180'
                )}
                aria-hidden="true"
              />
              {expandLabel && <span className="sr-only">{expandLabel}</span>}
            </button>
          ) : (
            <div className="min-w-0">
              <div className="text-[17px] font-semibold text-[var(--ink)] truncate" dir="auto">
                {title}
              </div>
              {subtitle && (
                <div className="text-[14px] text-[var(--ink-soft)] truncate">
                  {subtitle}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-start min-w-0">
          {status}
        </div>

        <div className="flex flex-col items-end justify-center min-w-0">
          {amount !== undefined && <Money amount={amount} size="row" className="text-[var(--ink)]" />}
          {amountLabel && (
            <span className="text-[14px] text-[var(--ink-soft)] whitespace-nowrap">
              {amountLabel}
            </span>
          )}
        </div>

        {actions && (
          <div className="flex items-center justify-end gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {/* Compact / Mobile Card Layout (container < 800px) */}
      <div className="@[800px]:hidden space-y-3 min-w-0">
        <div className="grid grid-cols-[48px_minmax(0,1fr)_auto] gap-3 items-start">
          <div className="shrink-0">{avatar}</div>

          <div className="min-w-0">
            {isExpandable ? (
              <button
                type="button"
                onClick={onRowClick}
                aria-expanded={expanded}
                className="w-full text-start min-h-[44px] flex items-start justify-between gap-1.5 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[18px] font-semibold text-[var(--ink)] truncate" dir="auto">
                    {title}
                  </div>
                  {subtitle && (
                    <div className="text-[14px] text-[var(--ink-soft)] truncate mt-0.5">
                      {subtitle}
                    </div>
                  )}
                </div>
                <ChevronDown
                  size={18}
                  className={cn(
                    'shrink-0 text-[var(--ink-soft)] mt-1 transition-transform',
                    expanded && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <div className="min-w-0">
                <div className="text-[18px] font-semibold text-[var(--ink)] truncate" dir="auto">
                  {title}
                </div>
                {subtitle && (
                  <div className="text-[14px] text-[var(--ink-soft)] truncate mt-0.5">
                    {subtitle}
                  </div>
                )}
              </div>
            )}

            {status && <div className="mt-2">{status}</div>}
          </div>

          <div className="flex flex-col items-end shrink-0 text-end">
            {amount !== undefined && <Money amount={amount} size="row" className="text-[var(--ink)]" />}
            {amountLabel && (
              <span className="text-[14px] text-[var(--ink-soft)] whitespace-nowrap mt-0.5">
                {amountLabel}
              </span>
            )}
          </div>
        </div>

        {actions && (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] min-[360px]:grid-cols-2 gap-3 pt-3 border-t border-[var(--line)] [&>*]:w-full [&>*]:min-h-[48px]">
            {actions}
          </div>
        )}
      </div>

      {/* Expandable child drawer */}
      {expanded && expandedContent && (
        <div className="mt-3 pt-3 border-t border-[var(--line)] @[800px]:mt-0 @[800px]:px-6 @[800px]:pb-4 @[800px]:pt-3 @[800px]:bg-[var(--surface-soft)]/50">
          {expandedContent}
        </div>
      )}
    </div>
  )
}

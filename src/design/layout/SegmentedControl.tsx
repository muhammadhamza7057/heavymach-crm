import { useRef, type ReactNode } from 'react'
import { cn } from '../utils'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  count?: number
  icon?: ReactNode
}

interface SegmentedControlProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: SegmentedOption<T>[]
  tone?: 'brand' | 'ink'
  ariaLabel?: string
  className?: string
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  tone = 'ink',
  ariaLabel = 'Filter options',
  className,
}: SegmentedControlProps<T>) {
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    const isRtl = document.documentElement.dir === 'rtl'
    let nextIdx = -1
    if (e.key === 'ArrowRight') {
      nextIdx = isRtl ? (idx - 1 + options.length) % options.length : (idx + 1) % options.length
    } else if (e.key === 'ArrowLeft') {
      nextIdx = isRtl ? (idx + 1) % options.length : (idx - 1 + options.length) % options.length
    } else if (e.key === 'Home') {
      nextIdx = 0
    } else if (e.key === 'End') {
      nextIdx = options.length - 1
    }
    if (nextIdx >= 0) {
      e.preventDefault()
      onChange(options[nextIdx].value)
      btnRefs.current[nextIdx]?.focus()
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-[16px] border border-[var(--line)] bg-[var(--surface-soft)] p-1',
        className
      )}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            ref={el => {
              btnRefs.current[idx] = el
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={e => handleKeyDown(e, idx)}
            className={cn(
              'inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 rounded-[12px] text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer',
              active
                ? tone === 'brand'
                  ? 'bg-[var(--brand)] text-white shadow-sm'
                  : 'bg-[var(--ink)] text-[var(--surface)] shadow-sm'
                : 'text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface)]/60'
            )}
          >
            {opt.icon && <span className="inline-flex shrink-0">{opt.icon}</span>}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  'inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full text-[14px] font-semibold tabular-nums',
                  active
                    ? tone === 'brand'
                      ? 'bg-[var(--brand-hover)] text-white'
                      : 'bg-[var(--surface)] text-[var(--ink)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)]'
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

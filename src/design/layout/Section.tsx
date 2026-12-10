import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { cn } from '../utils'

type GapToken = 4 | 8 | 12 | 16 | 24 | 32

const GAP_CLASSES: Record<GapToken, string> = {
  4: 'gap-1',
  8: 'gap-2',
  12: 'gap-3',
  16: 'gap-4',
  24: 'gap-6',
  32: 'gap-8',
}

interface StackProps extends ComponentPropsWithoutRef<'div'> {
  gap?: GapToken
}

export function Stack({ gap = 16, className, children, ...props }: StackProps) {
  return (
    <div className={cn('flex flex-col min-w-0', GAP_CLASSES[gap], className)} {...props}>
      {children}
    </div>
  )
}

interface RowProps extends ComponentPropsWithoutRef<'div'> {
  gap?: GapToken
  wrap?: boolean
  align?: 'start' | 'center' | 'end' | 'stretch'
  justify?: 'start' | 'center' | 'end' | 'between'
}

export function Row({
  gap = 12,
  wrap = false,
  align = 'center',
  justify = 'start',
  className,
  children,
  ...props
}: RowProps) {
  const aligns = {
    start: 'items-start',
    center: 'items-center',
    end: 'items-end',
    stretch: 'items-stretch',
  }
  const justifies = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
  }
  return (
    <div
      className={cn(
        'flex flex-row min-w-0',
        GAP_CLASSES[gap],
        wrap && 'flex-wrap',
        aligns[align],
        justifies[justify],
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

interface SectionProps {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function Section({ title, action, children, className }: SectionProps) {
  return (
    <section className={cn('space-y-4 lg:space-y-5 min-w-0', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 flex-wrap min-w-0">
          {title && (
            <h2 className="text-[20px] lg:text-[24px] font-semibold leading-tight text-[var(--ink)] min-w-0">
              {title}
            </h2>
          )}
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

interface CardProps extends ComponentPropsWithoutRef<'div'> {
  padding?: 'none' | 'compact' | 'default' | 'spacious'
  clip?: boolean
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ padding = 'default', clip = false, className, children, ...props }, ref) => {
    const paddings = {
      none: 'p-0',
      compact: 'p-4',
      default: 'p-4 lg:p-6',
      spacious: 'p-6 lg:p-8',
    }
    return (
      <div
        ref={ref}
        className={cn(
          'bg-[var(--surface)] border border-[var(--line)] rounded-[20px] min-w-0',
          '[box-shadow:var(--shadow-card)]',
          clip && 'overflow-hidden',
          paddings[padding],
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }
)
Card.displayName = 'Card'

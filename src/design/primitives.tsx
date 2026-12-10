import React, { forwardRef, useId, useState, useEffect, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import * as RadixDialog from '@radix-ui/react-dialog'
import * as RadixTabs from '@radix-ui/react-tabs'
import * as RadixTooltip from '@radix-ui/react-tooltip'
import * as RadixSelect from '@radix-ui/react-select'
import * as RadixProgress from '@radix-ui/react-progress'
import * as RadixSwitch from '@radix-ui/react-switch'
import * as RadixLabel from '@radix-ui/react-label'
import * as RadixSlider from '@radix-ui/react-slider'
import * as RadixAvatar from '@radix-ui/react-avatar'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Check, ChevronDown, AlertCircle, Info } from 'lucide-react'
import { cn } from './utils'

// Re-export layout system primitives so everything shares one source of truth
export {
  Page,
  PageHeader,
  Section,
  Card,
  Stack,
  Row,
  Button,
  LinkButton,
  AnchorButton,
  StatusChip,
  Money,
  SegmentedControl,
  DataRow,
} from './layout'
export type { ButtonVariant, ButtonSize, ChipVariant, SegmentedOption } from './layout'

// ── Input ─────────────────────────────────────────────────────────────────────

interface InputProps extends ComponentPropsWithoutRef<'input'> {
  label?: string
  error?: string
  hint?: string
  leftElement?: ReactNode
  rightElement?: ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftElement, rightElement, className, id, ...props }, ref) => {
    const autoId = useId()
    const inputId = id ?? `input-${autoId}`
    return (
      <div className="flex flex-col gap-1.5 w-full min-w-0">
        {label && (
          <RadixLabel.Root htmlFor={inputId} className="text-[15px] font-semibold text-[var(--ink)]">
            {label}
          </RadixLabel.Root>
        )}
        <div
          className={cn(
            'flex items-center gap-2 min-h-[48px] w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] transition-colors min-w-0',
            'focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/20',
            error && 'border-[var(--danger)] focus-within:border-[var(--danger)] focus-within:ring-[var(--danger)]/20',
            leftElement ? 'ps-3.5' : 'ps-4',
            rightElement ? 'pe-1' : 'pe-4'
          )}
        >
          {leftElement && (
            <div className="text-[var(--ink-faint)] pointer-events-none flex items-center shrink-0">
              {leftElement}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'flex-1 min-w-0 min-h-[46px] bg-transparent text-[var(--ink)] text-[16px] outline-none placeholder:text-[var(--ink-faint)] disabled:opacity-60',
              className
            )}
            {...props}
          />
          {rightElement && (
            <div className="flex items-center shrink-0">
              {rightElement}
            </div>
          )}
        </div>
        {error && (
          <p className="flex items-center gap-1.5 text-[14px] font-medium text-[var(--danger-text)]">
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        {hint && !error && (
          <p className="flex items-center gap-1.5 text-[14px] text-[var(--ink-soft)]">
            <Info size={15} className="shrink-0" aria-hidden="true" />
            <span>{hint}</span>
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = 'Input'

// ── Textarea ──────────────────────────────────────────────────────────────────

interface TextareaProps extends ComponentPropsWithoutRef<'textarea'> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const autoId = useId()
    const inputId = id ?? `textarea-${autoId}`
    return (
      <div className="flex flex-col gap-1.5 w-full min-w-0">
        {label && (
          <RadixLabel.Root htmlFor={inputId} className="text-[15px] font-semibold text-[var(--ink)]">
            {label}
          </RadixLabel.Root>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={cn(
            'w-full rounded-[14px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]',
            'p-4 text-[16px] outline-none placeholder:text-[var(--ink-faint)]',
            'focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20',
            'transition-colors resize-none min-h-[104px]',
            error && 'border-[var(--danger)]',
            className
          )}
          {...props}
        />
        {error && (
          <p className="text-[14px] font-medium text-[var(--danger-text)] flex items-center gap-1.5">
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        {hint && !error && <p className="text-[14px] text-[var(--ink-soft)]">{hint}</p>}
      </div>
    )
  }
)
Textarea.displayName = 'Textarea'

// ── Avatar ────────────────────────────────────────────────────────────────────

interface AvatarProps {
  src?: string
  name: string
  size?: 'sm' | 'md' | '48' | 'lg' | 'xl'
  className?: string
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const sizes = {
    sm: 'h-10 w-10 text-[14px]',
    md: 'h-12 w-12 text-[15px]',
    '48': 'h-12 w-12 text-[15px]',
    lg: 'h-14 w-14 text-[17px]',
    xl: 'h-20 w-20 text-[22px]',
  }
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <RadixAvatar.Root
      className={cn(
        'relative flex shrink-0 overflow-hidden rounded-full border border-[var(--line)]',
        sizes[size],
        className
      )}
    >
      <RadixAvatar.Image src={src} alt={name} className="aspect-square h-full w-full object-cover" />
      <RadixAvatar.Fallback className="flex h-full w-full items-center justify-center bg-[var(--surface-soft)] text-[var(--ink)] font-semibold">
        {initials || '?'}
      </RadixAvatar.Fallback>
    </RadixAvatar.Root>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-[14px] bg-[var(--surface-soft)]',
        className
      )}
    />
  )
}

// ── Dialog / Bottom Sheet ─────────────────────────────────────────────────────

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  closeLabel?: string
  children: ReactNode
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  closeLabel = 'Close',
  children,
  className,
  size = 'md',
}: DialogProps) {
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild>
              <motion.div
                className="fixed inset-0 z-50 bg-black/60"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              />
            </RadixDialog.Overlay>
            <RadixDialog.Content asChild>
              <motion.div
                className={cn(
                  'fixed left-1/2 top-1/2 z-50 w-[calc(100%-32px)] max-h-[90dvh] overflow-y-auto',
                  'bg-[var(--surface)] border border-[var(--line)] rounded-[28px] p-6 shadow-2xl',
                  'focus:outline-none',
                  sizes[size],
                  className
                )}
                initial={{ opacity: 0, x: '-50%', y: '-46%', scale: 0.96 }}
                animate={{ opacity: 1, x: '-50%', y: '-50%', scale: 1 }}
                exit={{ opacity: 0, x: '-50%', y: '-48%', scale: 0.96 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="min-w-0">
                    <RadixDialog.Title className="text-[20px] font-bold text-[var(--ink)]">
                      {title}
                    </RadixDialog.Title>
                    {description && (
                      <RadixDialog.Description className="mt-1 text-[15px] text-[var(--ink-soft)]">
                        {description}
                      </RadixDialog.Description>
                    )}
                  </div>
                  <RadixDialog.Close asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[14px] border border-[var(--line)] text-[14px] font-semibold text-[var(--ink-soft)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] transition-colors shrink-0 cursor-pointer"
                    >
                      <X size={18} aria-hidden="true" />
                      <span>{closeLabel}</span>
                    </button>
                  </RadixDialog.Close>
                </div>
                {children}
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  )
}

// ── Bottom Sheet ──────────────────────────────────────────────────────────────

interface BottomSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  closeLabel?: string
  children: ReactNode
  className?: string
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  closeLabel = 'Close',
  children,
  className,
}: BottomSheetProps) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild>
              <motion.div
                className="fixed inset-0 z-50 bg-black/60"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              />
            </RadixDialog.Overlay>
            <RadixDialog.Content asChild>
              <motion.div
                className={cn(
                  'fixed bottom-0 inset-x-0 z-50',
                  'bg-[var(--surface)] border-t border-[var(--line)] rounded-t-[28px] pb-[env(safe-area-inset-bottom)]',
                  'focus:outline-none max-h-[92dvh] overflow-y-auto',
                  className
                )}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              >
                <div className="flex justify-center pt-3 pb-1">
                  <div className="h-1.5 w-12 rounded-full bg-[var(--line)]" />
                </div>
                <div className="flex items-start justify-between gap-3 px-6 py-3">
                  <div className="min-w-0">
                    <RadixDialog.Title className="text-[20px] font-bold text-[var(--ink)]">
                      {title}
                    </RadixDialog.Title>
                    {description && (
                      <RadixDialog.Description className="mt-1 text-[15px] text-[var(--ink-soft)]">
                        {description}
                      </RadixDialog.Description>
                    )}
                  </div>
                  <RadixDialog.Close asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-[14px] border border-[var(--line)] text-[14px] font-semibold text-[var(--ink-soft)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] shrink-0 cursor-pointer"
                    >
                      <X size={18} aria-hidden="true" />
                      <span>{closeLabel}</span>
                    </button>
                  </RadixDialog.Close>
                </div>
                <div className="px-6 pb-6">{children}</div>
              </motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  )
}

// ── Responsive Modal (Dialog on desktop >= 1024px, BottomSheet on mobile) ─────

export function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  )
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setIsDesktop(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isDesktop
}

export function ResponsiveModal(props: DialogProps) {
  const isDesktop = useIsDesktop()
  if (isDesktop) return <Dialog {...props} />
  return <BottomSheet {...props} />
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

export const Tabs = RadixTabs.Root
export const TabsList = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof RadixTabs.List>
>(({ className, ...props }, ref) => (
  <RadixTabs.List
    ref={ref}
    className={cn(
      'flex gap-1 border-b border-[var(--line)] overflow-x-auto no-scrollbar',
      className
    )}
    {...props}
  />
))
TabsList.displayName = 'TabsList'

export const TabsTrigger = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<typeof RadixTabs.Trigger>
>(({ className, ...props }, ref) => (
  <RadixTabs.Trigger
    ref={ref}
    className={cn(
      'relative inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-4 py-2.5 text-[15px] font-semibold text-[var(--ink-soft)] whitespace-nowrap shrink-0',
      'transition-colors hover:text-[var(--ink)] cursor-pointer',
      'data-[state=active]:text-[var(--ink)]',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]',
      'rounded-t-[12px]',
      'data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:inset-x-0 data-[state=active]:after:h-[3px] data-[state=active]:after:bg-[var(--accent)] data-[state=active]:after:rounded-full',
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = 'TabsTrigger'

export const TabsContent = RadixTabs.Content

// ── Select ────────────────────────────────────────────────────────────────────

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value?: string
  onValueChange?: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  label?: string
  error?: string
  disabled?: boolean
  id?: string
}

export function Select({ value, onValueChange, options, placeholder, label, error, disabled, id }: SelectProps) {
  const autoId = useId()
  const selectId = id ?? `select-${autoId}`
  return (
    <div className="flex flex-col gap-1.5 w-full min-w-0">
      {label && (
        <RadixLabel.Root htmlFor={selectId} className="text-[15px] font-semibold text-[var(--ink)]">
          {label}
        </RadixLabel.Root>
      )}
      <RadixSelect.Root value={value} onValueChange={onValueChange} disabled={disabled}>
        <RadixSelect.Trigger
          id={selectId}
          className={cn(
            'flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[14px]',
            'border border-[var(--line)] bg-[var(--surface)] px-4 text-[16px]',
            'text-[var(--ink)] outline-none cursor-pointer',
            'hover:border-[var(--ink-faint)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'data-[placeholder]:text-[var(--ink-faint)]',
            error && 'border-[var(--danger)]'
          )}
          aria-label={label}
        >
          <RadixSelect.Value placeholder={placeholder} />
          <RadixSelect.Icon>
            <ChevronDown size={18} className="text-[var(--ink-soft)] shrink-0" />
          </RadixSelect.Icon>
        </RadixSelect.Trigger>
        <RadixSelect.Portal>
          <RadixSelect.Content
            className="z-[70] min-w-[200px] max-h-[300px] overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface)] shadow-xl"
            position="popper"
            sideOffset={4}
          >
            <RadixSelect.Viewport className="p-1.5">
              {options.map(opt => (
                <RadixSelect.Item
                  key={opt.value}
                  value={opt.value}
                  className={cn(
                    'flex items-center gap-2 rounded-[10px] px-3 min-h-[44px] text-[15px] text-[var(--ink)]',
                    'outline-none cursor-pointer',
                    'hover:bg-[var(--surface-soft)] focus:bg-[var(--surface-soft)]',
                    'data-[state=checked]:text-[var(--brand-text)] data-[state=checked]:font-semibold'
                  )}
                >
                  <RadixSelect.ItemIndicator>
                    <Check size={16} />
                  </RadixSelect.ItemIndicator>
                  <RadixSelect.ItemText>{opt.label}</RadixSelect.ItemText>
                </RadixSelect.Item>
              ))}
            </RadixSelect.Viewport>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
      {error && (
        <p className="text-[14px] font-medium text-[var(--danger-text)] flex items-center gap-1.5">
          <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}

// ── Progress (RTL-aware) ──────────────────────────────────────────────────

interface ProgressProps {
  value: number // 0-100
  className?: string
  indicatorClassName?: string
  ariaLabel?: string
}

export function Progress({ value, className, indicatorClassName, ariaLabel = 'Progress' }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <RadixProgress.Root
      value={clamped}
      aria-label={ariaLabel}
      className={cn('relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]', className)}
    >
      <RadixProgress.Indicator
        className={cn('h-full bg-[var(--brand)] transition-all duration-500 ease-out rounded-full', indicatorClassName)}
        style={{ width: `${clamped}%` }}
      />
    </RadixProgress.Root>
  )
}

// ── Switch ────────────────────────────────────────────────────────────────────

interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: string
  description?: string
  disabled?: boolean
}

export function Switch({ checked, onCheckedChange, label, description, disabled }: SwitchProps) {
  const autoId = useId()
  const id = `switch-${autoId}`
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <RadixLabel.Root htmlFor={id} className="text-[15px] font-semibold text-[var(--ink)] cursor-pointer">
          {label}
        </RadixLabel.Root>
        {description && <p className="text-[14px] text-[var(--ink-soft)] mt-0.5">{description}</p>}
      </div>
      <RadixSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          'peer inline-flex h-11 w-16 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent p-1 transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'data-[state=checked]:bg-[var(--brand)] data-[state=unchecked]:bg-[var(--line)]'
        )}
      >
        <RadixSwitch.Thumb
          className={cn(
            'pointer-events-none block h-8 w-8 rounded-full bg-white shadow-md ring-0 transition-transform',
            'data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5 data-[state=unchecked]:translate-x-0'
          )}
        />
      </RadixSwitch.Root>
    </div>
  )
}

// ── Slider (48px thumb, RTL aware) ────────────────────────────────────────────

interface SliderProps {
  value: number[]
  onValueChange: (value: number[]) => void
  min?: number
  max?: number
  step?: number
  label?: string
  ariaLabel?: string
  ticks?: number[]
  className?: string
  dir?: 'ltr' | 'rtl'
}

export function Slider({ value, onValueChange, min = 0, max = 100, step = 1, label, ariaLabel, ticks, className, dir }: SliderProps) {
  const docDir = dir ?? (typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr')
  const accessibleName = ariaLabel ?? label ?? 'Slider'
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {label && <span className="text-[15px] font-semibold text-[var(--ink)]">{label}</span>}
      <RadixSlider.Root
        dir={docDir}
        className="relative flex w-full touch-none select-none items-center min-h-[48px]"
        value={value}
        onValueChange={onValueChange}
        min={min}
        max={max}
        step={step}
      >
        <RadixSlider.Track className="relative h-2.5 w-full grow overflow-hidden rounded-full bg-[var(--surface-soft)]">
          <RadixSlider.Range className="absolute h-full bg-[var(--accent)] rounded-full" />
        </RadixSlider.Track>
        <RadixSlider.Thumb
          aria-label={accessibleName}
          className={cn(
            'block h-12 w-12 rounded-full border-[3px] border-[var(--accent)] bg-[var(--surface)] shadow-md',
            'transition-transform hover:scale-105',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2',
            'cursor-grab active:cursor-grabbing'
          )}
        />
      </RadixSlider.Root>
      {ticks && (
        <div className="flex justify-between">
          {ticks.map(tick => (
            <span
              key={tick}
              className={cn(
                'text-[14px] tabular-nums',
                tick === value[0] ? 'text-[var(--accent-text)] font-bold' : 'text-[var(--ink-soft)]'
              )}
            >
              {tick}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Tooltip ───────────────────────────────────────────────────────────────────

interface TooltipProps {
  content: string
  children: ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
}

export function Tooltip({ content, children, side = 'top' }: TooltipProps) {
  return (
    <RadixTooltip.Provider delayDuration={400}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side={side}
            sideOffset={4}
            className="z-50 rounded-[10px] bg-[var(--ink)] px-3 py-1.5 text-[14px] text-[var(--surface)] shadow-md"
          >
            {content}
            <RadixTooltip.Arrow className="fill-[var(--ink)]" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  )
}

// ── Empty State ───────────────────────────────────────────────────────────────

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-14 px-6 text-center rounded-[20px] border border-[var(--line)] bg-[var(--surface)]">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-soft)] text-[var(--ink-soft)]">
        {icon}
      </div>
      <div className="space-y-1.5 max-w-md">
        <h3 className="text-[18px] font-semibold text-[var(--ink)]">{title}</h3>
        {description && <p className="text-[15px] text-[var(--ink-soft)]">{description}</p>}
      </div>
      {action}
    </div>
  )
}

// ── Toast ─────────────────────────────────────────────────────────────────────

interface ToastState {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

let toastListeners: ((toasts: ToastState[]) => void)[] = []
let toastQueue: ToastState[] = []

function uid2() {
  return Math.random().toString(36).slice(2)
}

export function showToast(message: string, type: ToastState['type'] = 'info') {
  const toast: ToastState = { id: uid2(), message, type }
  toastQueue = [...toastQueue, toast]
  toastListeners.forEach(l => l([...toastQueue]))
  setTimeout(() => {
    toastQueue = toastQueue.filter(t => t.id !== toast.id)
    toastListeners.forEach(l => l([...toastQueue]))
  }, 4000)
}

export function ToastContainer() {
  const [toasts, setToasts] = React.useState<ToastState[]>([])

  React.useEffect(() => {
    toastListeners.push(setToasts)
    return () => {
      toastListeners = toastListeners.filter(l => l !== setToasts)
    }
  }, [])

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-[calc(100%-32px)] max-w-sm pointer-events-none lg:bottom-6">
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={cn(
              'flex items-center gap-3 rounded-[14px] px-4 py-3 text-[15px] font-semibold shadow-lg pointer-events-auto',
              toast.type === 'success' && 'bg-[var(--brand)] text-white',
              toast.type === 'error' && 'bg-[var(--danger)] text-white',
              toast.type === 'info' && 'bg-[var(--ink)] text-[var(--surface)]'
            )}
          >
            {toast.type === 'success' && <Check size={18} className="shrink-0" />}
            {toast.type === 'error' && <AlertCircle size={18} className="shrink-0" />}
            <span>{toast.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

import { addMonths, startOfDay, differenceInDays, isBefore } from 'date-fns'
import type { Sale, Installment, InstallmentWithStatus, Payment } from '@/data/types'

/**
 * Generate the installment schedule for a sale.
 * Equal monthly amounts; rounding remainder goes to the last installment.
 */
export function generatePlan(sale: Sale): Installment[] {
  const { id: saleId, totalPriceRs, downPaymentRs, numberOfMonths, startDate } = sale
  const principal = totalPriceRs - downPaymentRs
  const baseAmount = Math.floor(principal / numberOfMonths)
  const remainder = principal - baseAmount * numberOfMonths

  const installments: Installment[] = []

  for (let i = 0; i < numberOfMonths; i++) {
    const dueDate = addMonths(new Date(startDate), i)
    const isLast = i === numberOfMonths - 1
    const amountDue = isLast ? baseAmount + remainder : baseAmount

    installments.push({
      id: `${saleId}-inst-${i + 1}`,
      saleId,
      installmentNumber: i + 1,
      dueDate,
      amountDue,
    })
  }

  return installments
}

/**
 * Derive status and paid/remaining for each installment from payment history.
 * Payments are applied oldest-installment-first.
 * Short payment leaves balance on the same installment.
 * Overpayment carries to next installment.
 */
export function deriveInstallmentStatuses(
  installments: Installment[],
  payments: Payment[],
  today: Date = new Date()
): InstallmentWithStatus[] {
  // Sum all non-reversed effective payments
  const totalPaid = payments
    .filter(p => !p.isReversed && !p.reversedPaymentId)
    .reduce((sum, p) => sum + p.amount, 0)

  // Also subtract reversed amounts (reversals are offsetting entries with negative or tracked)
  // Actually: reversed payments have isReversed=true, reversal entries have reversedPaymentId set
  // We count only "clean" payments: not reversed, and not reversal entries
  const effectivePaid = payments
    .filter(p => !p.isReversed && !p.reversedPaymentId)
    .reduce((sum, p) => sum + p.amount, 0)

  const sorted = [...installments].sort((a, b) => a.installmentNumber - b.installmentNumber)
  let remaining = effectivePaid

  const todayStart = startOfDay(today)

  return sorted.map(inst => {
    const paidForThis = Math.min(remaining, inst.amountDue)
    remaining = Math.max(0, remaining - inst.amountDue)

    const paidAmount = paidForThis
    const remainingAmount = inst.amountDue - paidAmount
    const isPaid = remainingAmount <= 0

    const dueDateStart = startOfDay(new Date(inst.dueDate))
    const isPastDue = isBefore(dueDateStart, todayStart)
    const daysLate = isPastDue && !isPaid ? differenceInDays(todayStart, dueDateStart) : undefined

    let status: 'paid' | 'due' | 'overdue'
    if (isPaid) {
      status = 'paid'
    } else if (isPastDue) {
      status = 'overdue'
    } else {
      status = 'due'
    }

    return {
      ...inst,
      status,
      paidAmount,
      remainingAmount,
      daysLate,
    }
  })
}

export interface AllocationResult {
  allocations: Array<{
    installmentNumber: number
    installmentId: string
    amountApplied: number
    remainingOnInstallment: number
    fullyClears: boolean
  }>
  totalApplied: number
  carryOver: number
  description: string
}

/**
 * Preview how a payment will be allocated across installments.
 * Oldest unpaid first. Short payment leaves balance. Carry forward for overpayment.
 * This is an isolated pure function — change business rules here only.
 */
export function allocatePayment(
  installments: InstallmentWithStatus[],
  paymentAmount: number
): AllocationResult {
  if (paymentAmount <= 0) {
    return {
      allocations: [],
      totalApplied: 0,
      carryOver: 0,
      description: 'No amount to allocate.',
    }
  }

  const unpaid = installments
    .filter(i => i.status !== 'paid')
    .sort((a, b) => a.installmentNumber - b.installmentNumber)

  if (unpaid.length === 0) {
    return {
      allocations: [],
      totalApplied: 0,
      carryOver: paymentAmount,
      description: 'All installments are already paid.',
    }
  }

  let remaining = paymentAmount
  const allocations: AllocationResult['allocations'] = []

  for (const inst of unpaid) {
    if (remaining <= 0) break
    const apply = Math.min(remaining, inst.remainingAmount)
    remaining -= apply
    allocations.push({
      installmentNumber: inst.installmentNumber,
      installmentId: inst.id,
      amountApplied: apply,
      remainingOnInstallment: inst.remainingAmount - apply,
      fullyClears: apply >= inst.remainingAmount,
    })
  }

  // Build human description
  const cleared = allocations.filter(a => a.fullyClears)
  const partial = allocations.filter(a => !a.fullyClears)

  let description = ''
  if (cleared.length === 1 && partial.length === 0 && remaining === 0) {
    description = `Clears installment ${cleared[0].installmentNumber}.`
  } else if (cleared.length === 1 && partial.length === 0 && remaining > 0) {
    description = `Clears installment ${cleared[0].installmentNumber}. Rs ${remaining.toLocaleString('en-PK')} carries to installment ${cleared[0].installmentNumber + 1}.`
  } else if (cleared.length > 1 && partial.length === 0 && remaining === 0) {
    const nums = cleared.map(a => a.installmentNumber).join(', ')
    description = `Clears installments ${nums}.`
  } else if (cleared.length > 1 && partial.length === 0 && remaining > 0) {
    const nums = cleared.map(a => a.installmentNumber).join(', ')
    description = `Clears installments ${nums}. Rs ${remaining.toLocaleString('en-PK')} carries forward.`
  } else if (cleared.length === 0 && partial.length === 1) {
    description = `Partial payment on installment ${partial[0].installmentNumber}. Rs ${partial[0].remainingOnInstallment.toLocaleString('en-PK')} still outstanding.`
  } else if (cleared.length >= 1 && partial.length === 1) {
    const nums = cleared.map(a => a.installmentNumber).join(', ')
    description = `Clears installment${cleared.length > 1 ? 's' : ''} ${nums}. Partial payment on installment ${partial[0].installmentNumber} — Rs ${partial[0].remainingOnInstallment.toLocaleString('en-PK')} still outstanding.`
  } else {
    description = `Applies to ${allocations.length} installment(s).`
  }

  return {
    allocations,
    totalApplied: paymentAmount - remaining,
    carryOver: remaining,
    description,
  }
}

/**
 * Check if a sale is complete (all installments paid)
 */
export function isSaleComplete(installments: InstallmentWithStatus[]): boolean {
  return installments.every(i => i.status === 'paid')
}

/**
 * Get total paid and remaining for a sale
 */
export function getSaleTotals(
  sale: Sale,
  installments: InstallmentWithStatus[]
): { totalPaid: number; totalRemaining: number } {
  const totalPaid = installments.reduce((sum, i) => sum + i.paidAmount, 0)
  const totalRemaining = installments.reduce((sum, i) => sum + i.remainingAmount, 0)
  return { totalPaid, totalRemaining }
}

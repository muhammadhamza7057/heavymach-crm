import { describe, it, expect } from 'vitest'
import { addMonths, subDays } from 'date-fns'
import { generatePlan, deriveInstallmentStatuses, allocatePayment } from './installments'
import type { Sale, Payment } from '@/data/types'

// ─── Helper builders ──────────────────────────────────────────────────────────

function makeSale(overrides: Partial<Sale> = {}): Sale {
  return {
    id: 'sale-test',
    customerId: 'cust-1',
    machineId: 'mach-1',
    totalPriceRs: 1_000_000,
    downPaymentRs: 100_000,
    numberOfMonths: 10,
    startDate: new Date('2024-01-01'),
    createdAt: new Date('2024-01-01'),
    createdBy: 'admin-1',
    status: 'active',
    hasStampPaper: true,
    hasCnicCopy: true,
    ...overrides,
  }
}

function makePayment(saleId: string, amount: number, date: Date, reversed = false): Payment {
  return {
    id: `pay-${Math.random()}`,
    saleId,
    amount,
    date,
    method: 'cash',
    recordedBy: 'admin-1',
    createdAt: date,
    isReversed: reversed,
  }
}

// ─── generatePlan ─────────────────────────────────────────────────────────────

describe('generatePlan', () => {
  it('generates the correct number of installments', () => {
    const sale = makeSale({ numberOfMonths: 12 })
    const plan = generatePlan(sale)
    expect(plan).toHaveLength(12)
  })

  it('installment numbers are 1-based and sequential', () => {
    const plan = generatePlan(makeSale({ numberOfMonths: 6 }))
    expect(plan.map(i => i.installmentNumber)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('equal amounts with rounding remainder on last installment', () => {
    // 900_000 / 10 = 90_000 exactly, no rounding needed
    const sale = makeSale({ totalPriceRs: 1_000_000, downPaymentRs: 100_000, numberOfMonths: 10 })
    const plan = generatePlan(sale)
    plan.forEach(inst => expect(inst.amountDue).toBe(90_000))
  })

  it('puts rounding remainder on last installment', () => {
    // 100 / 3 = 33 * 3 = 99, remainder 1 → last installment is 34
    const sale = makeSale({ totalPriceRs: 200, downPaymentRs: 100, numberOfMonths: 3 })
    const plan = generatePlan(sale)
    expect(plan[0].amountDue).toBe(33)
    expect(plan[1].amountDue).toBe(33)
    expect(plan[2].amountDue).toBe(34)
  })

  it('total of all installments equals principal', () => {
    const sale = makeSale({ totalPriceRs: 7_777_777, downPaymentRs: 1_000_000, numberOfMonths: 36 })
    const plan = generatePlan(sale)
    const total = plan.reduce((s, i) => s + i.amountDue, 0)
    expect(total).toBe(7_777_777 - 1_000_000)
  })

  it('due dates are monthly from start date', () => {
    const start = new Date('2024-03-15')
    const sale = makeSale({ startDate: start, numberOfMonths: 3 })
    const plan = generatePlan(sale)
    expect(plan[0].dueDate.getMonth()).toBe(2) // March = 2
    expect(plan[1].dueDate.getMonth()).toBe(3) // April = 3
    expect(plan[2].dueDate.getMonth()).toBe(4) // May = 4
  })

  it('all installment IDs are unique', () => {
    const plan = generatePlan(makeSale({ numberOfMonths: 24 }))
    const ids = plan.map(i => i.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('handles 1-month plan', () => {
    const sale = makeSale({ totalPriceRs: 500_000, downPaymentRs: 100_000, numberOfMonths: 1 })
    const plan = generatePlan(sale)
    expect(plan).toHaveLength(1)
    expect(plan[0].amountDue).toBe(400_000)
  })
})

// ─── deriveInstallmentStatuses ────────────────────────────────────────────────

describe('deriveInstallmentStatuses', () => {
  const today = new Date('2024-06-15')
  const sale = makeSale({ numberOfMonths: 6, startDate: new Date('2024-01-15') })
  const installments = generatePlan(sale)
  // Due dates: Jan 15, Feb 15, Mar 15, Apr 15, May 15, Jun 15

  it('installments before today with no payment are overdue', () => {
    const statuses = deriveInstallmentStatuses(installments, [], today)
    // Jan, Feb, Mar, Apr, May are past — overdue (no payments)
    expect(statuses[0].status).toBe('overdue')
    expect(statuses[4].status).toBe('overdue')
  })

  it('today\'s installment with no payment is overdue or due', () => {
    const statuses = deriveInstallmentStatuses(installments, [], today)
    // Jun 15 == today — due (not past)
    expect(statuses[5].status).toBe('due')
  })

  it('installment with full payment is paid', () => {
    // 900_000 principal / 6 months = 150_000 per installment
    const payment = makePayment('sale-test', 150_000, new Date('2024-01-14'))
    const statuses = deriveInstallmentStatuses(installments, [payment], today)
    expect(statuses[0].status).toBe('paid')
    expect(statuses[0].paidAmount).toBe(150_000)
    expect(statuses[0].remainingAmount).toBe(0)
  })

  it('payment clears oldest first, carries to next', () => {
    // Pay 300_000 — should clear first two installments (150_000 each)
    const payment = makePayment('sale-test', 300_000, new Date('2024-01-14'))
    const statuses = deriveInstallmentStatuses(installments, [payment], today)
    expect(statuses[0].status).toBe('paid')
    expect(statuses[1].status).toBe('paid')
    expect(statuses[2].status).toBe('overdue')
  })

  it('short payment leaves balance on first installment', () => {
    const payment = makePayment('sale-test', 50_000, new Date('2024-01-14'))
    const statuses = deriveInstallmentStatuses(installments, [payment], today)
    expect(statuses[0].status).toBe('overdue')
    expect(statuses[0].paidAmount).toBe(50_000)
    expect(statuses[0].remainingAmount).toBe(100_000)
  })

  it('reversed payments are excluded', () => {
    const payment = makePayment('sale-test', 90_000, new Date('2024-01-14'), true)
    const statuses = deriveInstallmentStatuses(installments, [payment], today)
    expect(statuses[0].status).not.toBe('paid')
  })

  it('daysLate is computed for overdue installments', () => {
    // Jan 15 to Jun 15 = 5 months (approx 150 days)
    const statuses = deriveInstallmentStatuses(installments, [], today)
    expect(statuses[0].daysLate).toBeGreaterThan(100)
  })

  it('future installments are "due"', () => {
    const futureSale = makeSale({ numberOfMonths: 3, startDate: new Date('2024-07-15') })
    const futureInst = generatePlan(futureSale)
    const statuses = deriveInstallmentStatuses(futureInst, [], today)
    statuses.forEach(s => expect(s.status).toBe('due'))
  })
})

// ─── allocatePayment ──────────────────────────────────────────────────────────

describe('allocatePayment', () => {
  const sale = makeSale({ numberOfMonths: 3, totalPriceRs: 400, downPaymentRs: 100 })
  const installments = generatePlan(sale)
  // 300 / 3 = 100 each
  const yesterday = subDays(new Date(), 1)
  const statuses = deriveInstallmentStatuses(installments, [], yesterday)
  // All 3 are overdue or due (past yesterday)

  it('exact payment clears first installment only', () => {
    const result = allocatePayment(statuses, 100)
    expect(result.allocations).toHaveLength(1)
    expect(result.allocations[0].fullyClears).toBe(true)
    expect(result.allocations[0].installmentNumber).toBe(1)
    expect(result.carryOver).toBe(0)
  })

  it('overpayment carries to next installment', () => {
    const result = allocatePayment(statuses, 150)
    expect(result.allocations).toHaveLength(2)
    expect(result.allocations[0].fullyClears).toBe(true)
    expect(result.allocations[1].amountApplied).toBe(50)
    expect(result.allocations[1].fullyClears).toBe(false)
    expect(result.carryOver).toBe(0)
  })

  it('payment clearing multiple full installments', () => {
    const result = allocatePayment(statuses, 300)
    expect(result.allocations.every(a => a.fullyClears)).toBe(true)
    expect(result.allocations).toHaveLength(3)
    expect(result.carryOver).toBe(0)
  })

  it('overpayment beyond all installments shows carryOver', () => {
    const result = allocatePayment(statuses, 400)
    expect(result.carryOver).toBe(100)
  })

  it('short payment leaves balance', () => {
    const result = allocatePayment(statuses, 50)
    expect(result.allocations).toHaveLength(1)
    expect(result.allocations[0].fullyClears).toBe(false)
    expect(result.allocations[0].remainingOnInstallment).toBe(50)
  })

  it('zero amount returns empty allocation', () => {
    const result = allocatePayment(statuses, 0)
    expect(result.allocations).toHaveLength(0)
    expect(result.totalApplied).toBe(0)
  })

  it('payment on already-paid installments is handled', () => {
    const allPaidStatuses = statuses.map(s => ({ ...s, status: 'paid' as const, remainingAmount: 0 }))
    const result = allocatePayment(allPaidStatuses, 100)
    expect(result.allocations).toHaveLength(0)
    expect(result.carryOver).toBe(100)
    expect(result.description).toMatch(/already paid/i)
  })

  it('description mentions partial payment', () => {
    const result = allocatePayment(statuses, 150)
    // 150 = clears #1 (100) + partial #2 (50 of 100)
    expect(result.description).toMatch(/partial/i)
  })
})

// ─── Money formatting ─────────────────────────────────────────────────────────

import { formatMoney, amountInWords, formatMoneyCompact } from './money'

describe('formatMoney', () => {
  it('formats zero', () => {
    expect(formatMoney(0)).toBe('Rs 0')
  })

  it('formats thousands with comma', () => {
    expect(formatMoney(1_250_000)).toContain('1,250,000')
  })

  it('formatMoneyCompact shows lakh', () => {
    expect(formatMoneyCompact(500_000)).toBe('Rs 5.0L')
  })

  it('formatMoneyCompact shows crore', () => {
    expect(formatMoneyCompact(10_000_000)).toBe('Rs 1.0Cr')
  })
})

describe('amountInWords', () => {
  it('converts basic amounts', () => {
    expect(amountInWords(100)).toMatch(/one hundred/i)
  })

  it('converts lakh', () => {
    expect(amountInWords(500_000)).toMatch(/lakh/i)
  })

  it('converts zero', () => {
    expect(amountInWords(0)).toMatch(/zero/i)
  })
})

// ─── Search normalization ─────────────────────────────────────────────────────

import { normalizeForSearch, maskCnic, globalSearch } from './search'

describe('normalizeForSearch', () => {
  it('lowercases input', () => {
    expect(normalizeForSearch('HELLO')).toBe('hello')
  })

  it('normalizes Muhammad variants', () => {
    expect(normalizeForSearch('Mohammad Ahmed')).toBe('muhammad ahmed')
    expect(normalizeForSearch('Mohammed Khan')).toBe('muhammad khan')
    expect(normalizeForSearch('Muhammed Ali')).toBe('muhammad ali')
  })

  it('normalizes spaces', () => {
    expect(normalizeForSearch('  hello   world  ')).toBe('hello world')
  })

  it('normalizes hyphens', () => {
    expect(normalizeForSearch('35202-1234567-1')).toBe('35202 1234567 1')
  })
})

describe('maskCnic', () => {
  it('masks middle 7 digits', () => {
    const masked = maskCnic('35202-1234567-1')
    expect(masked).toBe('35202-*******-1')
  })

  it('handles unformatted CNIC', () => {
    const masked = maskCnic('3520212345671')
    expect(masked).toBe('35202-*******-1')
  })
})

// ─── Dashboard customer grouping ─────────────────────────────────────────────

import { groupAttentionInstallmentsByCustomer } from './dashboard'
import type { Customer, Machine, InstallmentWithStatus } from '@/data/types'

describe('groupAttentionInstallmentsByCustomer', () => {
  const cust1: Customer = {
    id: 'c1',
    name: 'Ghulam Hussain Qureshi',
    phone: '+92 315 8889990',
    cnic: '36302-8889990-8',
    address: 'Old City',
    city: 'Multan',
    createdAt: new Date('2024-01-01'),
    createdBy: 'admin-1',
    remindersPaused: false,
  }
  const cust2: Customer = {
    id: 'c2',
    name: 'Muhammad Tariq',
    phone: '+92 300 1234567',
    cnic: '35202-1234567-1',
    address: 'G-9/2',
    city: 'Islamabad',
    createdAt: new Date('2024-01-02'),
    createdBy: 'admin-1',
    remindersPaused: false,
  }
  const mach1: Machine = {
    id: 'm1',
    category: 'excavator',
    brand: 'Caterpillar',
    model: '320D',
    year: 2021,
    chassisNumber: 'CAT320D-1',
    engineNumber: 'ENG-1',
    priceRs: 15_000_000,
    photoUrls: [],
    status: 'on-installment',
    createdAt: new Date('2024-01-01'),
    createdBy: 'admin-1',
  }
  const mach2: Machine = {
    id: 'm2',
    category: 'loader',
    brand: 'Komatsu',
    model: 'WA380',
    year: 2022,
    chassisNumber: 'KOM-2',
    engineNumber: 'ENG-2',
    priceRs: 12_000_000,
    photoUrls: [],
    status: 'on-installment',
    createdAt: new Date('2024-01-02'),
    createdBy: 'admin-1',
  }
  const sale1 = makeSale({ id: 's1', customerId: 'c1', machineId: 'm1' })
  const sale2 = makeSale({ id: 's2', customerId: 'c2', machineId: 'm2' })

  const insts: InstallmentWithStatus[] = [
    {
      id: 's1-11',
      saleId: 's1',
      installmentNumber: 11,
      dueDate: new Date('2026-11-08'),
      amountDue: 250_000,
      status: 'overdue',
      paidAmount: 0,
      remainingAmount: 250_000,
      daysLate: 31,
    },
    {
      id: 's1-10',
      saleId: 's1',
      installmentNumber: 10,
      dueDate: new Date('2026-10-09'),
      amountDue: 250_000,
      status: 'overdue',
      paidAmount: 0,
      remainingAmount: 250_000,
      daysLate: 61,
    },
    {
      id: 's2-5',
      saleId: 's2',
      installmentNumber: 5,
      dueDate: new Date('2026-12-02'),
      amountDue: 350_000,
      status: 'overdue',
      paidAmount: 0,
      remainingAmount: 350_000,
      daysLate: 7,
    },
  ]

  it('groups multiple installments for the same customer into one row', () => {
    const groups = groupAttentionInstallmentsByCustomer(insts, [sale1, sale2], [cust1, cust2], [mach1, mach2])
    expect(groups).toHaveLength(2)
    expect(groups[0].customer.id).toBe('c1')
    expect(groups[0].count).toBe(2)
    expect(groups[0].totalRemaining).toBe(500_000)
    expect(groups[0].oldestDaysLate).toBe(61)
  })

  it('orders items inside a group from oldest installment first', () => {
    const groups = groupAttentionInstallmentsByCustomer(insts, [sale1, sale2], [cust1, cust2], [mach1, mach2])
    expect(groups[0].items.map(i => i.installment.installmentNumber)).toEqual([10, 11])
    expect(groups[0].primaryInstallment.installmentNumber).toBe(10)
  })

  it('sorts customer groups by oldest days late descending', () => {
    const groups = groupAttentionInstallmentsByCustomer(insts, [sale1, sale2], [cust1, cust2], [mach1, mach2])
    expect(groups[0].oldestDaysLate).toBe(61)
    expect(groups[1].oldestDaysLate).toBe(7)
  })

  it('handles empty input safely', () => {
    expect(groupAttentionInstallmentsByCustomer([], [sale1], [cust1], [mach1])).toEqual([])
  })
})

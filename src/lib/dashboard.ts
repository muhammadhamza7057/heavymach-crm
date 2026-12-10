import type { Customer, InstallmentWithStatus, Machine, Sale } from '@/data/types'

export interface GroupedAttentionItem {
  installment: InstallmentWithStatus
  sale: Sale
  machine: Machine
}

export interface CustomerAttentionGroup {
  customer: Customer
  items: GroupedAttentionItem[]
  totalRemaining: number
  count: number
  oldestDaysLate: number
  earliestDueDate: Date
  primaryInstallment: InstallmentWithStatus
  primarySale: Sale
  machineNames: string[]
}

/**
 * Group installment attention rows by customer so a customer with multiple
 * overdue or due installments appears as one clear summary row that can be expanded.
 */
export function groupAttentionInstallmentsByCustomer(
  installments: InstallmentWithStatus[],
  sales: Sale[],
  customers: Customer[],
  machines: Machine[]
): CustomerAttentionGroup[] {
  const saleMap = new Map(sales.map(s => [s.id, s]))
  const customerMap = new Map(customers.map(c => [c.id, c]))
  const machineMap = new Map(machines.map(m => [m.id, m]))

  const groups = new Map<string, CustomerAttentionGroup>()

  for (const inst of installments) {
    const sale = saleMap.get(inst.saleId)
    if (!sale) continue
    const customer = customerMap.get(sale.customerId)
    const machine = machineMap.get(sale.machineId)
    if (!customer || !machine) continue

    const entry: GroupedAttentionItem = { installment: inst, sale, machine }
    const existing = groups.get(customer.id)

    if (!existing) {
      groups.set(customer.id, {
        customer,
        items: [entry],
        totalRemaining: inst.remainingAmount,
        count: 1,
        oldestDaysLate: inst.daysLate ?? 0,
        earliestDueDate: new Date(inst.dueDate),
        primaryInstallment: inst,
        primarySale: sale,
        machineNames: [`${machine.brand} ${machine.model}`],
      })
    } else {
      existing.items.push(entry)
      existing.totalRemaining += inst.remainingAmount
      existing.count += 1
      const daysLate = inst.daysLate ?? 0
      if (daysLate > existing.oldestDaysLate) {
        existing.oldestDaysLate = daysLate
      }
      const d = new Date(inst.dueDate)
      if (d.getTime() < existing.earliestDueDate.getTime()) {
        existing.earliestDueDate = d
        existing.primaryInstallment = inst
        existing.primarySale = sale
      }
      const machineLabel = `${machine.brand} ${machine.model}`
      if (!existing.machineNames.includes(machineLabel)) {
        existing.machineNames.push(machineLabel)
      }
    }
  }

  const result = Array.from(groups.values())

  // Sort items within each group oldest/lowest installment number first
  for (const g of result) {
    g.items.sort(
      (a, b) =>
        new Date(a.installment.dueDate).getTime() - new Date(b.installment.dueDate).getTime() ||
        a.installment.installmentNumber - b.installment.installmentNumber
    )
    g.primaryInstallment = g.items[0].installment
    g.primarySale = g.items[0].sale
  }

  // Sort groups: most late days first, then earliest due date, then highest amount
  result.sort((a, b) => {
    if (b.oldestDaysLate !== a.oldestDaysLate) {
      return b.oldestDaysLate - a.oldestDaysLate
    }
    const dateDiff = a.earliestDueDate.getTime() - b.earliestDueDate.getTime()
    if (dateDiff !== 0) return dateDiff
    return b.totalRemaining - a.totalRemaining
  })

  return result
}

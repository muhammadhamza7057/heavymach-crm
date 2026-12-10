/**
 * Mock repository implementations backed by localStorage.
 * All methods are async with a 100-200ms realistic delay.
 * Swap this module for Supabase implementations without changing components.
 */

import { addDays, isBefore, isAfter, startOfMonth, endOfMonth, startOfDay } from 'date-fns'
import type {
  Admin, Customer, Machine, Sale, Installment, Payment,
  Document, VoiceNote, ReminderLog, AuditEntry, Settings,
  InstallmentWithStatus, SaleSummary, DashboardStats,
} from '../types'
import {
  ADMINS, CUSTOMERS, MACHINES, SALES,
  ALL_INSTALLMENTS, PAYMENTS, DOCUMENTS,
  VOICE_NOTES, REMINDER_LOGS, AUDIT_ENTRIES, DEFAULT_SETTINGS
} from '../seed'
import { deriveInstallmentStatuses, getSaleTotals } from '@/lib/installments'
import type {
  CustomerRepository, MachineRepository, SaleRepository,
  InstallmentRepository, PaymentRepository, DocumentRepository,
  VoiceNoteRepository, ReminderLogRepository, AuditRepository,
  SettingsRepository, AdminRepository, DashboardRepository,
} from './index'

// ── Helpers ───────────────────────────────────────────────────────────────────

function delay(ms = 100 + Math.random() * 100): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function getStore<T>(key: string, seed: T[]): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      // Revive Date objects
      return parsed.map((item: T) => reviveDates(item))
    }
  } catch {
    // ignore
  }
  // Seed on first access
  localStorage.setItem(key, JSON.stringify(seed))
  return seed
}

function setStore<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data))
}

function reviveDates<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj
  if (Array.isArray(obj)) return obj.map(reviveDates) as unknown as T
  const result = {} as T
  for (const key of Object.keys(obj as object)) {
    const val = (obj as Record<string, unknown>)[key]
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
      (result as Record<string, unknown>)[key] = new Date(val)
    } else if (val !== null && typeof val === 'object') {
      (result as Record<string, unknown>)[key] = reviveDates(val)
    } else {
      (result as Record<string, unknown>)[key] = val
    }
  }
  return result
}

// ── Store keys ────────────────────────────────────────────────────────────────

const KEYS = {
  seedVersion: 'hm_seed_version',
  admins: 'hm_admins',
  customers: 'hm_customers',
  machines: 'hm_machines',
  sales: 'hm_sales',
  installments: 'hm_installments',
  payments: 'hm_payments',
  documents: 'hm_documents',
  voiceNotes: 'hm_voice_notes',
  reminderLogs: 'hm_reminder_logs',
  auditEntries: 'hm_audit_entries',
  settings: 'hm_settings',
}

const CURRENT_SEED_VERSION = 'v2'

function ensureSeedVersion() {
  try {
    if (localStorage.getItem(KEYS.seedVersion) !== CURRENT_SEED_VERSION) {
      Object.values(KEYS).forEach(k => localStorage.removeItem(k))
      localStorage.setItem(KEYS.seedVersion, CURRENT_SEED_VERSION)
    }
  } catch {
    // ignore
  }
}

ensureSeedVersion()

// ── Admin Repository ──────────────────────────────────────────────────────────

export const adminRepo: AdminRepository = {
  async list() {
    await delay()
    return getStore<Admin>(KEYS.admins, ADMINS)
  },
  async get(id) {
    await delay()
    return getStore<Admin>(KEYS.admins, ADMINS).find(a => a.id === id) ?? null
  },
  async create(data) {
    await delay()
    const admins = getStore<Admin>(KEYS.admins, ADMINS)
    const admin: Admin = { ...data, id: `admin-${uid()}`, createdAt: new Date() }
    setStore(KEYS.admins, [...admins, admin])
    return admin
  },
  async update(id, data) {
    await delay()
    const admins = getStore<Admin>(KEYS.admins, ADMINS)
    const updated = admins.map(a => a.id === id ? { ...a, ...data } : a)
    setStore(KEYS.admins, updated)
    return updated.find(a => a.id === id)!
  },
  async deactivate(id) {
    return adminRepo.update(id, { isActive: false })
  },
}

// ── Customer Repository ───────────────────────────────────────────────────────

export const customerRepo: CustomerRepository = {
  async list() {
    await delay()
    return getStore<Customer>(KEYS.customers, CUSTOMERS)
  },
  async get(id) {
    await delay()
    return getStore<Customer>(KEYS.customers, CUSTOMERS).find(c => c.id === id) ?? null
  },
  async create(data) {
    await delay()
    const customers = getStore<Customer>(KEYS.customers, CUSTOMERS)
    const customer: Customer = { ...data, id: `cust-${uid()}`, createdAt: new Date() }
    setStore(KEYS.customers, [...customers, customer])
    return customer
  },
  async update(id, data) {
    await delay()
    const customers = getStore<Customer>(KEYS.customers, CUSTOMERS)
    const updated = customers.map(c => c.id === id ? { ...c, ...data } : c)
    setStore(KEYS.customers, updated)
    return updated.find(c => c.id === id)!
  },
}

// ── Machine Repository ────────────────────────────────────────────────────────

export const machineRepo: MachineRepository = {
  async list() {
    await delay()
    return getStore<Machine>(KEYS.machines, MACHINES)
  },
  async get(id) {
    await delay()
    return getStore<Machine>(KEYS.machines, MACHINES).find(m => m.id === id) ?? null
  },
  async create(data) {
    await delay()
    const machines = getStore<Machine>(KEYS.machines, MACHINES)
    const machine: Machine = { ...data, id: `mach-${uid()}`, createdAt: new Date() }
    setStore(KEYS.machines, [...machines, machine])
    return machine
  },
  async update(id, data) {
    await delay()
    const machines = getStore<Machine>(KEYS.machines, MACHINES)
    const updated = machines.map(m => m.id === id ? { ...m, ...data } : m)
    setStore(KEYS.machines, updated)
    return updated.find(m => m.id === id)!
  },
}

// ── Sale Repository ───────────────────────────────────────────────────────────

export const saleRepo: SaleRepository = {
  async list() {
    await delay()
    return getStore<Sale>(KEYS.sales, SALES)
  },
  async get(id) {
    await delay()
    return getStore<Sale>(KEYS.sales, SALES).find(s => s.id === id) ?? null
  },
  async getBySale(saleId) {
    return saleRepo.get(saleId)
  },
  async create(data) {
    await delay()
    const sales = getStore<Sale>(KEYS.sales, SALES)
    const sale: Sale = { ...data, id: `sale-${uid()}`, createdAt: new Date() }
    setStore(KEYS.sales, [...sales, sale])
    return sale
  },
  async update(id, data) {
    await delay()
    const sales = getStore<Sale>(KEYS.sales, SALES)
    const updated = sales.map(s => s.id === id ? { ...s, ...data } : s)
    setStore(KEYS.sales, updated)
    return updated.find(s => s.id === id)!
  },
}

// ── Installment Repository ────────────────────────────────────────────────────

export const installmentRepo: InstallmentRepository = {
  async listBySale(saleId) {
    await delay()
    return getStore<Installment>(KEYS.installments, ALL_INSTALLMENTS).filter(i => i.saleId === saleId)
  },
  async listAll() {
    await delay()
    return getStore<Installment>(KEYS.installments, ALL_INSTALLMENTS)
  },
  async createMany(installments) {
    await delay()
    const existing = getStore<Installment>(KEYS.installments, ALL_INSTALLMENTS)
    setStore(KEYS.installments, [...existing, ...installments])
    return installments
  },
}

// ── Payment Repository ────────────────────────────────────────────────────────

export const paymentRepo: PaymentRepository = {
  async listBySale(saleId) {
    await delay()
    return getStore<Payment>(KEYS.payments, PAYMENTS).filter(p => p.saleId === saleId)
  },
  async listAll() {
    await delay()
    return getStore<Payment>(KEYS.payments, PAYMENTS)
  },
  async create(data) {
    await delay()
    const payments = getStore<Payment>(KEYS.payments, PAYMENTS)
    const payment: Payment = { ...data, id: `pay-${uid()}`, createdAt: new Date() }
    setStore(KEYS.payments, [...payments, payment])
    return payment
  },
  async reverse(id, reason, adminId) {
    await delay()
    const payments = getStore<Payment>(KEYS.payments, PAYMENTS)
    const original = payments.find(p => p.id === id)
    if (!original) throw new Error('Payment not found')

    // Mark original as reversed
    const updatedPayments = payments.map(p =>
      p.id === id
        ? { ...p, isReversed: true, reversedBy: adminId, reversedAt: new Date(), reversalReason: reason }
        : p
    )

    // Create offsetting entry
    const reversal: Payment = {
      id: `pay-rev-${uid()}`,
      saleId: original.saleId,
      amount: original.amount,
      date: new Date(),
      method: original.method,
      note: `Reversal: ${reason}`,
      recordedBy: adminId,
      createdAt: new Date(),
      isReversed: false,
      reversedPaymentId: id,
    }

    setStore(KEYS.payments, [...updatedPayments, reversal])
    return reversal
  },
}

// ── Document Repository ───────────────────────────────────────────────────────

export const documentRepo: DocumentRepository = {
  async listByCustomer(customerId) {
    await delay()
    return getStore<Document>(KEYS.documents, DOCUMENTS).filter(d => d.customerId === customerId)
  },
  async listBySale(saleId) {
    await delay()
    return getStore<Document>(KEYS.documents, DOCUMENTS).filter(d => d.saleId === saleId)
  },
  async listAll() {
    await delay()
    return getStore<Document>(KEYS.documents, DOCUMENTS)
  },
  async create(data) {
    await delay()
    const documents = getStore<Document>(KEYS.documents, DOCUMENTS)
    const document: Document = { ...data, id: `doc-${uid()}` }
    setStore(KEYS.documents, [...documents, document])
    return document
  },
}

// ── Voice Note Repository ─────────────────────────────────────────────────────

export const voiceNoteRepo: VoiceNoteRepository = {
  async listByCustomer(customerId) {
    await delay()
    return getStore<VoiceNote>(KEYS.voiceNotes, VOICE_NOTES).filter(v => v.customerId === customerId)
  },
  async create(data) {
    await delay()
    const notes = getStore<VoiceNote>(KEYS.voiceNotes, VOICE_NOTES)
    const note: VoiceNote = { ...data, id: `vn-${uid()}` }
    setStore(KEYS.voiceNotes, [...notes, note])
    return note
  },
}

// ── Reminder Log Repository ───────────────────────────────────────────────────

export const reminderLogRepo: ReminderLogRepository = {
  async list() {
    await delay()
    return getStore<ReminderLog>(KEYS.reminderLogs, REMINDER_LOGS)
  },
  async retry(id) {
    await delay()
    const logs = getStore<ReminderLog>(KEYS.reminderLogs, REMINDER_LOGS)
    const updated = logs.map(l =>
      l.id === id ? { ...l, status: 'queued' as const, attempts: l.attempts + 1 } : l
    )
    setStore(KEYS.reminderLogs, updated)
    return updated.find(l => l.id === id)!
  },
}

// ── Audit Repository ──────────────────────────────────────────────────────────

export const auditRepo: AuditRepository = {
  async list() {
    await delay()
    return getStore<AuditEntry>(KEYS.auditEntries, AUDIT_ENTRIES)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  },
  async log(entry) {
    await delay(50)
    const entries = getStore<AuditEntry>(KEYS.auditEntries, AUDIT_ENTRIES)
    setStore(KEYS.auditEntries, [...entries, { ...entry, id: `audit-${uid()}` }])
  },
}

// ── Settings Repository ───────────────────────────────────────────────────────

export const settingsRepo: SettingsRepository = {
  async get() {
    await delay()
    const raw = localStorage.getItem(KEYS.settings)
    if (raw) {
      try {
        return JSON.parse(raw) as Settings
      } catch {
        // fall through
      }
    }
    return DEFAULT_SETTINGS
  },
  async update(data) {
    await delay()
    const current = await settingsRepo.get()
    const updated = { ...current, ...data }
    localStorage.setItem(KEYS.settings, JSON.stringify(updated))
    return updated
  },
}

// ── Dashboard Repository ──────────────────────────────────────────────────────

export const dashboardRepo: DashboardRepository = {
  async getStats(today = new Date()) {
    await delay(150)

    const [customers, sales, allInstallments, allPayments, admins] = await Promise.all([
      customerRepo.list(),
      saleRepo.list(),
      installmentRepo.listAll(),
      paymentRepo.listAll(),
      adminRepo.list(),
    ])

    const machines = await machineRepo.list()

    const todayStart = startOfDay(today)
    const monthStart = startOfMonth(today)
    const monthEnd = endOfMonth(today)
    const dueSoonCutoff = addDays(todayStart, 2)

    // Build installment statuses for all sales
    const allStatuses: InstallmentWithStatus[] = []
    const saleSummaries: SaleSummary[] = []

    for (const sale of sales) {
      if (sale.status === 'completed') continue
      const installments = allInstallments.filter(i => i.saleId === sale.id)
      const payments = allPayments.filter(p => p.saleId === sale.id)
      const statuses = deriveInstallmentStatuses(installments, payments, today)
      const customer = customers.find(c => c.id === sale.customerId)
      const machine = machines.find(m => m.id === sale.machineId)
      if (!customer || !machine) continue

      const { totalPaid, totalRemaining } = getSaleTotals(sale, statuses)
      const nextDue = statuses
        .filter(i => i.status !== 'paid')
        .sort((a, b) => a.installmentNumber - b.installmentNumber)[0]

      allStatuses.push(...statuses)
      saleSummaries.push({
        sale,
        customer,
        machine,
        installments: statuses,
        totalPaid,
        totalRemaining,
        nextDueInstallment: nextDue,
      })
    }

    // Monthly figures
    const toCollectThisMonth = allStatuses
      .filter(i => {
        const d = new Date(i.dueDate)
        return i.status !== 'paid' && !isBefore(d, monthStart) && !isAfter(d, monthEnd)
      })
      .reduce((sum, i) => sum + i.remainingAmount, 0)

    const collectedThisMonth = allPayments
      .filter(p => {
        const d = new Date(p.date)
        return !p.isReversed && !p.reversedPaymentId &&
          !isBefore(d, monthStart) && !isAfter(d, monthEnd)
      })
      .reduce((sum, p) => sum + p.amount, 0)

    const overdueAmount = allStatuses
      .filter(i => i.status === 'overdue')
      .reduce((sum, i) => sum + i.remainingAmount, 0)

    // Categorise installments
    const overdueInstallments = allStatuses.filter(i => i.status === 'overdue')
    const dueTodayInstallments = allStatuses.filter(i => {
      if (i.status === 'paid') return false
      const d = startOfDay(new Date(i.dueDate))
      return d.getTime() === todayStart.getTime()
    })
    const dueSoonInstallments = allStatuses.filter(i => {
      if (i.status === 'paid') return false
      const d = startOfDay(new Date(i.dueDate))
      return isAfter(d, todayStart) && !isAfter(d, dueSoonCutoff)
    })

    // Recent payments with names
    const adminMap = Object.fromEntries(admins.map(a => [a.id, a.name]))
    const customerMap = Object.fromEntries(customers.map(c => [c.id, c.name]))
    const saleCustomerMap = Object.fromEntries(sales.map(s => [s.id, s.customerId]))
    const saleMachineMap = Object.fromEntries(sales.map(s => [s.id, s.machineId]))
    const machineNameMap = Object.fromEntries(machines.map(m => [m.id, `${m.brand} ${m.model}`]))

    const recentPayments = [...allPayments]
      .filter(p => !p.isReversed && !p.reversedPaymentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
      .map(p => ({
        ...p,
        adminName: adminMap[p.recordedBy] ?? 'Unknown',
        customerName: customerMap[saleCustomerMap[p.saleId]] ?? 'Unknown',
        machineName: machineNameMap[saleMachineMap[p.saleId]] ?? 'Unknown',
      }))

    // Incomplete sales
    const incompleteSales = saleSummaries.filter(ss =>
      !ss.sale.hasStampPaper || !ss.sale.hasCnicCopy ||
      !ss.customer.photoUrl || ss.machine.photoUrls.length === 0
    ).slice(0, 5)

    return {
      toCollectThisMonth,
      collectedThisMonth,
      overdueAmount,
      totalCustomers: customers.length,
      overdueInstallments,
      dueSoonInstallments,
      dueTodayInstallments,
      recentPayments,
      incompleteSales,
    }
  },
}

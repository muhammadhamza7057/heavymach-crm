// Repository interfaces — swap mock for Supabase without touching components

import type {
  Admin, Customer, Machine, Sale, Installment, Payment,
  Document, VoiceNote, ReminderLog, AuditEntry, Settings,
  InstallmentWithStatus, SaleSummary, DashboardStats,
} from '../types'

export interface CustomerRepository {
  list(): Promise<Customer[]>
  get(id: string): Promise<Customer | null>
  create(data: Omit<Customer, 'id' | 'createdAt'>): Promise<Customer>
  update(id: string, data: Partial<Customer>): Promise<Customer>
}

export interface MachineRepository {
  list(): Promise<Machine[]>
  get(id: string): Promise<Machine | null>
  create(data: Omit<Machine, 'id' | 'createdAt'>): Promise<Machine>
  update(id: string, data: Partial<Machine>): Promise<Machine>
}

export interface SaleRepository {
  list(): Promise<Sale[]>
  get(id: string): Promise<Sale | null>
  getBySale(saleId: string): Promise<Sale | null>
  create(data: Omit<Sale, 'id' | 'createdAt'>): Promise<Sale>
  update(id: string, data: Partial<Sale>): Promise<Sale>
}

export interface InstallmentRepository {
  listBySale(saleId: string): Promise<Installment[]>
  listAll(): Promise<Installment[]>
  createMany(installments: Omit<Installment, never>[]): Promise<Installment[]>
}

export interface PaymentRepository {
  listBySale(saleId: string): Promise<Payment[]>
  listAll(): Promise<Payment[]>
  create(data: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment>
  reverse(id: string, reason: string, adminId: string): Promise<Payment>
}

export interface DocumentRepository {
  listByCustomer(customerId: string): Promise<Document[]>
  listBySale(saleId: string): Promise<Document[]>
  listAll(): Promise<Document[]>
  create(data: Omit<Document, 'id'>): Promise<Document>
}

export interface VoiceNoteRepository {
  listByCustomer(customerId: string): Promise<VoiceNote[]>
  create(data: Omit<VoiceNote, 'id'>): Promise<VoiceNote>
}

export interface ReminderLogRepository {
  list(): Promise<ReminderLog[]>
  retry(id: string): Promise<ReminderLog>
}

export interface AuditRepository {
  list(): Promise<AuditEntry[]>
  log(entry: Omit<AuditEntry, 'id'>): Promise<void>
}

export interface SettingsRepository {
  get(): Promise<Settings>
  update(data: Partial<Settings>): Promise<Settings>
}

export interface AdminRepository {
  list(): Promise<Admin[]>
  get(id: string): Promise<Admin | null>
  create(data: Omit<Admin, 'id' | 'createdAt'>): Promise<Admin>
  update(id: string, data: Partial<Admin>): Promise<Admin>
  deactivate(id: string): Promise<Admin>
}

export interface DashboardRepository {
  getStats(today?: Date): Promise<DashboardStats>
}

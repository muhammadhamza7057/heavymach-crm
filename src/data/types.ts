// Core domain types for HeavyMach CRM

export type MachineCategory =
  | 'excavator'
  | 'loader'
  | 'roller'
  | 'dump-truck'
  | 'forklift'
  | 'crane'
  | 'backhoe'
  | 'other'

export type InstallmentStatus = 'paid' | 'due' | 'overdue'

export type SaleStatus = 'active' | 'completed' | 'defaulted'

export type MachineStatus = 'available' | 'on-installment' | 'sold'

export type PaymentMethod = 'cash' | 'bank-transfer' | 'cheque' | 'other'

export type ReminderStatus = 'queued' | 'sent' | 'delivered' | 'failed'

export type DocumentType = 'stamp-paper' | 'agreement' | 'cnic-copy'

export interface Admin {
  id: string
  name: string
  email: string
  avatarUrl?: string
  isActive: boolean
  createdAt: Date
}

export interface Customer {
  id: string
  name: string
  nameUrdu?: string
  phone: string
  cnic: string // stored unmasked, displayed masked
  address: string
  city: string
  photoUrl?: string
  cnicFrontUrl?: string
  cnicBackUrl?: string
  createdAt: Date
  createdBy: string // admin id
  remindersPaused: boolean
}

export interface Machine {
  id: string
  category: MachineCategory
  brand: string
  model: string
  year: number
  chassisNumber: string
  engineNumber: string
  details?: string
  priceRs: number // integer rupees
  photoUrls: string[] // first is cover
  status: MachineStatus
  createdAt: Date
  createdBy: string
}

export interface Sale {
  id: string
  customerId: string
  machineId: string
  totalPriceRs: number
  downPaymentRs: number
  numberOfMonths: number
  startDate: Date // first installment due date
  createdAt: Date
  createdBy: string
  status: SaleStatus
  hasStampPaper: boolean
  hasCnicCopy: boolean
  stampPaperNumber?: string
}

export interface Installment {
  id: string
  saleId: string
  installmentNumber: number // 1-based
  dueDate: Date
  amountDue: number // integer rupees (last one may differ due to rounding)
  // Status is DERIVED, not stored
}

export interface Payment {
  id: string
  saleId: string
  amount: number // integer rupees
  date: Date
  method: PaymentMethod
  note?: string
  recordedBy: string // admin id
  createdAt: Date
  isReversed: boolean
  reversedBy?: string
  reversedAt?: Date
  reversalReason?: string
  reversedPaymentId?: string // if this is an offsetting entry
}

export interface Document {
  id: string
  customerId: string
  saleId?: string
  type: DocumentType
  fileUrl: string
  fileName: string
  paperNumber?: string // for stamp papers
  uploadedAt: Date
  uploadedBy: string
}

export interface VoiceNote {
  id: string
  customerId: string
  saleId?: string
  label: string
  audioUrl: string
  durationSeconds: number
  mimeType: 'audio/webm' | 'audio/mp4'
  recordedAt: Date
  recordedBy: string
}

export interface ReminderLog {
  id: string
  customerId: string
  installmentId: string
  saleId: string
  scheduledAt: Date
  sentAt?: Date
  status: ReminderStatus
  messageTemplate: string
  errorText?: string
  attempts: number
}

export interface AuditEntry {
  id: string
  adminId: string
  adminName: string
  action: string
  entityType: string
  entityId: string
  details?: string
  timestamp: Date
  ipAddress?: string
}

export interface Settings {
  shopName: string
  logoUrl?: string
  whatsappNumber: string
  reminderTimeHour: number // 0-23, Karachi time
  reminderTimeMinute: number
  daysBefore: number // days before due date to send first reminder
  overdueRepeatDays: number // repeat interval for overdue reminders
  currencySymbol: string
  themePreference: 'system' | 'light' | 'dark'
}

// Derived / computed types

export interface InstallmentWithStatus extends Installment {
  status: InstallmentStatus
  paidAmount: number
  remainingAmount: number
  daysLate?: number
}

export interface SaleSummary {
  sale: Sale
  customer: Customer
  machine: Machine
  installments: InstallmentWithStatus[]
  totalPaid: number
  totalRemaining: number
  nextDueInstallment?: InstallmentWithStatus
}

export interface DashboardStats {
  toCollectThisMonth: number
  collectedThisMonth: number
  overdueAmount: number
  totalCustomers: number
  overdueInstallments: InstallmentWithStatus[]
  dueSoonInstallments: InstallmentWithStatus[] // due in <=2 days
  dueTodayInstallments: InstallmentWithStatus[]
  recentPayments: (Payment & { adminName: string; customerName: string; machineName: string })[]
  incompleteSales: SaleSummary[]
}

export interface SearchResult {
  type: 'customer' | 'machine' | 'sale'
  id: string
  primaryText: string
  secondaryText: string
  photoUrl?: string
  status?: string
  url: string
}

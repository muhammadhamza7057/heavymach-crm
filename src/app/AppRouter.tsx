import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })))
const CustomersPage = lazy(() => import('@/features/customers/CustomersPage').then(m => ({ default: m.CustomersPage })))
const CustomerDetailPage = lazy(() => import('@/features/customers/CustomerDetailPage').then(m => ({ default: m.CustomerDetailPage })))
const AddCustomerPage = lazy(() => import('@/features/customers/AddCustomerPage').then(m => ({ default: m.AddCustomerPage })))
const MachinesPage = lazy(() => import('@/features/machines/MachinesPage').then(m => ({ default: m.MachinesPage })))
const MachineDetailPage = lazy(() => import('@/features/machines/MachineDetailPage').then(m => ({ default: m.MachineDetailPage })))
const AddMachinePage = lazy(() => import('@/features/machines/AddMachinePage').then(m => ({ default: m.AddMachinePage })))
const InstallmentsPage = lazy(() => import('@/features/installments/InstallmentsPage').then(m => ({ default: m.InstallmentsPage })))
const PaymentsPage = lazy(() => import('@/features/payments/PaymentsPage').then(m => ({ default: m.PaymentsPage })))
const DocumentsPage = lazy(() => import('@/features/documents/DocumentsPage').then(m => ({ default: m.DocumentsPage })))
const RemindersPage = lazy(() => import('@/features/reminders/RemindersPage').then(m => ({ default: m.RemindersPage })))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then(m => ({ default: m.SettingsPage })))
const NewSalePage = lazy(() => import('@/features/sales/NewSalePage').then(m => ({ default: m.NewSalePage })))

function RouteFallback() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="h-8 w-8 rounded-full border-2 border-[var(--brand)] border-t-transparent animate-spin" />
    </div>
  )
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/new" element={<AddCustomerPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="machines" element={<MachinesPage />} />
        <Route path="machines/new" element={<AddMachinePage />} />
        <Route path="machines/:id" element={<MachineDetailPage />} />
        <Route path="installments" element={<InstallmentsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="reminders" element={<RemindersPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="sales/new" element={<NewSalePage />} />
        <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
      </Routes>
    </Suspense>
  )
}

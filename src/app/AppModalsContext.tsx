import { createContext, useContext, useState, type ReactNode } from 'react'

interface AppModalsContextValue {
  addCustomerOpen: boolean
  addCustomerInitialName: string
  openAddCustomer: (initialName?: string) => void
  closeAddCustomer: () => void
  anyOverlayOpen: boolean
  setAnyOverlayOpen: (open: boolean) => void
}

const AppModalsContext = createContext<AppModalsContextValue | null>(null)

export function AppModalsProvider({ children }: { children: ReactNode }) {
  const [addCustomerOpen, setAddCustomerOpen] = useState(false)
  const [addCustomerInitialName, setAddCustomerInitialName] = useState('')
  const [anyOverlayOpen, setAnyOverlayOpen] = useState(false)

  function openAddCustomer(initialName = '') {
    setAddCustomerInitialName(initialName)
    setAddCustomerOpen(true)
  }

  function closeAddCustomer() {
    setAddCustomerOpen(false)
    setAddCustomerInitialName('')
  }

  return (
    <AppModalsContext.Provider
      value={{
        addCustomerOpen,
        addCustomerInitialName,
        openAddCustomer,
        closeAddCustomer,
        anyOverlayOpen,
        setAnyOverlayOpen,
      }}
    >
      {children}
    </AppModalsContext.Provider>
  )
}

export function useAppModals(): AppModalsContextValue {
  const ctx = useContext(AppModalsContext)
  if (!ctx) throw new Error('useAppModals must be used inside AppModalsProvider')
  return ctx
}

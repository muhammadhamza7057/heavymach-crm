import { useNavigate } from 'react-router-dom'
import { useIsDesktop } from '@/design/primitives'
import { SearchProvider } from '@/app/SearchContext'
import { AppModalsProvider } from '@/app/AppModalsContext'
import { MobileShell } from '@/app/MobileShell'
import { DesktopShell } from '@/app/DesktopShell'
import { AddCustomerModal } from '@/features/customers/AddCustomerModal'

export function ProtectedAppShellContent() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()

  return (
    <SearchProvider>
      <AppModalsProvider>
        {isDesktop ? <DesktopShell /> : <MobileShell />}
        <AddCustomerModal onCustomerCreated={c => navigate(`/app/customers/${c.id}`)} />
      </AppModalsProvider>
    </SearchProvider>
  )
}

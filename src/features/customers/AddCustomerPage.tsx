import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Page, PageHeader, Card } from '@/design/layout'
import { AddCustomerForm } from './AddCustomerModal'

export function AddCustomerPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  return (
    <Page maxWidth="narrow" bottomPad="app">
      <PageHeader
        title={t('customers.addTitle')}
        subtitle={t('customers.addSubtitle')}
        backTo="/app/customers"
        backLabel={t('common.back')}
      />
      <Card>
        <AddCustomerForm
          initialName={searchParams.get('name') ?? ''}
          onSaved={customer => navigate(`/app/customers/${customer.id}`)}
          onCancel={() => navigate(-1)}
        />
      </Card>
    </Page>
  )
}

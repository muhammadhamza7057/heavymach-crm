import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Plus, Wrench, ArrowRight } from 'lucide-react'
import { machineRepo } from '@/data/repositories/mock'
import {
  Page, PageHeader, Card, SegmentedControl, StatusChip, Money, LinkButton,
} from '@/design/layout'
import { Skeleton, EmptyState } from '@/design/primitives'
import { useSearch } from '@/app/SearchContext'
import type { MachineCategory } from '@/data/types'

export function MachinesPage() {
  const { t } = useTranslation()
  const { query } = useSearch()
  const [category, setCategory] = useState<MachineCategory | 'all'>('all')

  const { data: machines = [], isLoading } = useQuery({
    queryKey: ['machines'],
    queryFn: () => machineRepo.list(),
  })

  const categories: { value: MachineCategory | 'all'; label: string }[] = [
    { value: 'all', label: t('machines.categories.all') },
    { value: 'excavator', label: t('machines.categories.excavator') },
    { value: 'loader', label: t('machines.categories.loader') },
    { value: 'roller', label: t('machines.categories.roller') },
    { value: 'dump-truck', label: t('machines.categories.dump-truck') },
    { value: 'forklift', label: t('machines.categories.forklift') },
    { value: 'crane', label: t('machines.categories.crane') },
    { value: 'backhoe', label: t('machines.categories.backhoe') },
  ]

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return machines.filter(m => {
      const matchesSearch =
        !q ||
        `${m.brand} ${m.model}`.toLowerCase().includes(q) ||
        m.chassisNumber.toLowerCase().includes(q)
      const matchesCat = category === 'all' || m.category === category
      return matchesSearch && matchesCat
    })
  }, [machines, query, category])

  return (
    <Page bottomPad="app-fab">
      <PageHeader
        title={t('machines.title')}
        subtitle={t('machines.subtitle', { count: machines.length })}
        action={
          <div className="hidden lg:block">
            <LinkButton to="/app/machines/new" variant="primary" size="md" leftIcon={<Plus size={20} />}>
              {t('app.topBar.addMachine')}
            </LinkButton>
          </div>
        }
      />

      <SegmentedControl
        value={category}
        onChange={setCategory}
        tone="ink"
        ariaLabel={t('machines.title')}
        options={categories.map(c => ({
          value: c.value,
          label: c.label,
        }))}
      />

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className="h-56 rounded-[20px]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Wrench size={28} />}
          title={t('machines.emptyTitle')}
          description={t('machines.emptyDesc')}
          action={
            <LinkButton to="/app/machines/new" variant="primary" size="lg" leftIcon={<Plus size={20} />}>
              {t('app.topBar.addMachine')}
            </LinkButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {filtered.map(machine => (
            <Card key={machine.id} padding="none" clip className="flex flex-col">
              <div className="h-40 bg-[var(--surface-soft)] flex items-center justify-center border-b border-[var(--line)]">
                {machine.photoUrls.length > 0 ? (
                  <img
                    src={machine.photoUrls[0]}
                    alt={`${machine.brand} ${machine.model}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Wrench size={36} className="text-[var(--ink-soft)]" aria-hidden="true" />
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="min-w-0">
                    <h2 className="text-[18px] font-bold text-[var(--ink)] leading-snug">
                      {machine.brand} {machine.model}
                    </h2>
                    <p className="text-[14px] text-[var(--ink-soft)] mt-0.5">
                      {machine.year} · {t(`machines.categories.${machine.category}`)}
                    </p>
                  </div>
                  <StatusChip
                    variant={
                      machine.status === 'available'
                        ? 'paid'
                        : machine.status === 'on-installment'
                        ? 'accent'
                        : 'neutral'
                    }
                    label={
                      machine.status === 'available'
                        ? t('status.available')
                        : machine.status === 'on-installment'
                        ? t('status.onInstallment')
                        : t('status.sold')
                    }
                  />
                  <p className="text-[14px] font-mono text-[var(--ink-soft)] truncate">
                    {machine.chassisNumber}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--line)]">
                  <Money amount={machine.priceRs} size="row" align="start" className="text-[var(--ink)]" />
                  <LinkButton
                    to={`/app/machines/${machine.id}`}
                    variant="secondary"
                    size="sm"
                    rightIcon={<ArrowRight size={18} className="rtl:rotate-180" />}
                  >
                    {t('common.view')}
                  </LinkButton>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  )
}

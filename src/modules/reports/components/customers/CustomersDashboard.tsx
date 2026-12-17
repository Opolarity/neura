import { KpiCard } from '../shared/KpiCard';
import { TopCustomersTable } from './TopCustomersTable';
import { LoyaltyDistributionChart } from './LoyaltyDistributionChart';
import { CustomersGeoChart } from './CustomersGeoChart';
import { PurchaseFrequencyChart } from './PurchaseFrequencyChart';
import { NewVsReturningChart } from './NewVsReturningChart';
import { CustomersRecencyChart } from './CustomersRecencyChart';
import { CustomersParetoChart } from './CustomersParetoChart';
import { CustomersBySaleTypeChart } from './CustomersBySaleTypeChart';
import { CustomersByBranchChart } from './CustomersByBranchChart';
import { useCustomersDashboard } from '../../hooks/useCustomersDashboard';
import type { ReportsFilters } from '../../types/reports.types';
import { formatCurrency } from '@/shared/utils/currency';
import { isQueryReloading } from '../../utils/queryLoading';

interface CustomersDashboardProps {
  filters: ReportsFilters;
}

export function CustomersDashboard({ filters }: CustomersDashboardProps) {
  const dash = useCustomersDashboard(filters);
  const kpis = dash.kpis.data;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Compradores únicos"
          value={kpis?.unique_buyers ?? '—'}
          loading={dash.kpis.isLoading}
          subtitle={
            kpis
              ? `${kpis.total_orders} pedidos · ${kpis.orders_per_customer} por cliente`
              : 'en el periodo'
          }
        />
        <KpiCard
          title="Ticket promedio"
          value={kpis ? formatCurrency(kpis.avg_ticket) : '—'}
          loading={dash.kpis.isLoading}
        />
        <KpiCard
          title="Con cuenta registrada"
          value={kpis?.with_account ?? '—'}
          loading={dash.kpis.isLoading}
        />
        <KpiCard
          title="Sin cuenta"
          value={kpis?.without_account ?? '—'}
          loading={dash.kpis.isLoading}
        />
      </div>

      {/* Adquisición vs retención + frecuencia */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <NewVsReturningChart
            data={dash.newVsReturning.data ?? null}
            loading={dash.newVsReturning.isLoading}
          />
        </div>
        <PurchaseFrequencyChart
          data={dash.purchaseFrequency.data ?? []}
          loading={dash.purchaseFrequency.isLoading}
        />
      </div>

      {/* Lealtad (Top clientes pasó al final, a todo el ancho) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <LoyaltyDistributionChart
          data={dash.kpis.data?.loyalty_distribution ?? []}
          loading={dash.kpis.isLoading}
          byLoyalty={dash.byLoyalty.data ?? []}
        />
        <CustomersRecencyChart
          data={dash.recency.data ?? []}
          loading={dash.recency.isLoading}
        />
      </div>

      {/* Pareto */}
      <CustomersParetoChart
        data={dash.pareto.data ?? []}
        loading={dash.pareto.isLoading}
      />

      {/* Geo distribution */}
      <CustomersGeoChart
        data={dash.geoDistribution.data ?? null}
        loading={dash.geoDistribution.isLoading}
      />

      {/* Canal de venta + sucursal */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <CustomersBySaleTypeChart
          data={dash.bySaleType.data ?? []}
          loading={dash.bySaleType.isLoading}
        />
        <CustomersByBranchChart
          data={dash.byBranch.data ?? []}
          loading={dash.byBranch.isLoading}
        />
      </div>

      {/* Top clientes, al final */}
      <TopCustomersTable
        data={dash.topCustomers.data ?? []}
        loading={isQueryReloading(dash.topCustomers)}
        limit={dash.topLimit}
        onLimitChange={dash.setTopLimit}
      />
    </div>
  );
}

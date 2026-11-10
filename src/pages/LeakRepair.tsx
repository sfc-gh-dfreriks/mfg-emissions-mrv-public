import { usePageDeps } from '@/hooks/useFilters';
import { useQuery } from '@/hooks/useQuery';
import { fetchPage } from '@/lib/api';
import { formatDollar, formatNumber } from '@/lib/utils';
import MetricCard, { Activity, Calendar, CurrencyIcon, TrendingDown } from '@/components/MetricCard';
import ChartCard from '@/components/ChartCard';
import DataTable from '@/components/DataTable';
import ReactECharts from '@/components/Chart';
import PageState from '@/components/PageState';

const tch4 = (v: any) => (v == null ? '–' : `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} t CH4`);

export default function LeakRepair() {
  const { apiCompanies, apiCategories, deps, empty } = usePageDeps();
  const { data, loading, error } = useQuery(() => fetchPage('leak-repair', apiCompanies, apiCategories), deps);
  const k = data?.kpis ?? {};
  const w = k.worst;
  const tl = data?.timeline ?? [];
  // Detections and repair completions on one daily axis.
  const days = [...new Set([...tl.map((r: any) => r.day), ...(data?.orders ?? []).map((o: any) => o.completed)].filter(Boolean))].sort() as string[];
  return (
    <PageState loading={loading} error={error} empty={empty}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Super-Emitter Events" value={formatNumber(k.superEmitters)} icon={Activity} accent="border-rose-300/50 bg-gradient-to-br from-rose-50 to-red-50"
            delta={w ? `${w.facility}: up to ${formatNumber(w.maxKgH)} kg/h CH4 from ${w.firstDetected}` : 'No satellite detection ≥ 100 kg/h'} deltaType="negative" />
          <MetricCard title="Detection to Repair" value={w?.daysToRepair == null ? '–' : `${w.daysToRepair} days`} icon={Calendar} accent="border-amber-300/50 bg-gradient-to-br from-amber-50 to-yellow-50"
            delta={w ? `first repair completed ${w.firstRepair ?? 'not yet'}, last ${w.lastRepair ?? '–'}` : ''} deltaType="negative" />
          <MetricCard title="Methane Released Before Repair" value={tch4(w?.ch4TUntilRepair)} icon={TrendingDown} accent="border-violet-300/50 bg-gradient-to-br from-violet-50 to-indigo-50"
            delta={w ? `${formatNumber(Math.round((w.ch4TUntilRepair ?? 0) * 28))} t CO2e at mean ${Number(w.avgKgH).toFixed(0)} kg/h` : ''} deltaType="negative" />
          <MetricCard title="Repair Orders" value={formatNumber(k.orders)} icon={CurrencyIcon} accent="border-cyan-300/50 bg-gradient-to-br from-cyan-50 to-sky-50"
            delta={`${formatDollar(k.cost)} · avg ${Number(k.avgDaysOpen ?? 0).toFixed(1)} days open · ${formatNumber(k.openOrders)} open`} deltaType="neutral" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Plume Rate vs Repair Completions" subtitle="Satellite CH4 kg/h (line) and SAP PM repair orders completed (bars)" className="lg:col-span-2">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 70, right: 60, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: days }, yAxis: [{ type: 'value', name: 'kg/h CH4' }, { type: 'value', name: 'orders', minInterval: 1 }],
              series: [
                { name: 'Plume rate', type: 'line', connectNulls: true, data: days.map((d) => tl.find((r: any) => r.day === d)?.kgH ?? null), itemStyle: { color: '#ef4444' } },
                { name: 'Repairs completed', type: 'bar', yAxisIndex: 1, data: days.map((d) => (data?.orders ?? []).filter((o: any) => o.completed === d).length), itemStyle: { color: '#0f766e' } },
              ],
            }} style={{ height: 300 }} />
          </ChartCard>
          <ChartCard title="Super-Emitter Events" subtitle="OOOOb super-emitter threshold: 100 kg/h CH4" className="lg:col-span-2">
            <DataTable data={data?.events ?? []} columns={[
              { key: 'facility', label: 'Facility' }, { key: 'source', label: 'Equipment' }, { key: 'firstDetected', label: 'First detected' },
              { key: 'detections', label: 'Detections' }, { key: 'maxKgH', label: 'Max kg/h', format: (v: any) => Number(v).toFixed(1) },
              { key: 'orders', label: 'Orders' }, { key: 'firstRepair', label: 'First repair' }, { key: 'daysToRepair', label: 'Days to repair' },
              { key: 'ch4TUntilRepair', label: 'CH4 until repair (t)', format: (v: any) => (v == null ? '–' : Number(v).toFixed(1)) },
              { key: 'repairCost', label: 'Repair cost', format: formatDollar },
            ]} />
          </ChartCard>
          <ChartCard title="Repair Orders (SAP PM)" subtitle="Maintenance orders raised on emission-source equipment" className="lg:col-span-2">
            <DataTable data={data?.orders ?? []} columns={[
              { key: 'orderId', label: 'Order' }, { key: 'facility', label: 'Facility' }, { key: 'equipment', label: 'Equipment' }, { key: 'leak', label: 'Leak' },
              { key: 'created', label: 'Created' }, { key: 'completed', label: 'Completed' }, { key: 'daysOpen', label: 'Days open' },
              { key: 'cost', label: 'Cost', format: formatDollar }, { key: 'system', label: 'System' },
            ]} />
          </ChartCard>
        </div>
      </div>
    </PageState>
  );
}

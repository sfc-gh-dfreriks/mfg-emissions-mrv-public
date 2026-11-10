import { usePageDeps } from '@/hooks/useFilters';
import { useQuery } from '@/hooks/useQuery';
import { fetchPage } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import MetricCard, { Activity, Gauge, PieChart, Building2 } from '@/components/MetricCard';
import ChartCard from '@/components/ChartCard';
import DataTable from '@/components/DataTable';
import ReactECharts from '@/components/Chart';
import Bars from '@/components/Bars';
import PageState from '@/components/PageState';

const tco2e = (v: any) => (v == null ? '–' : `${formatNumber(Math.round(Number(v)))} t CO2e`);
const tch4 = (v: any) => (v == null ? '–' : `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} t CH4`);
const share = (v: any) => (v == null ? '–' : `${(Number(v) * 100).toFixed(1)}%`);

export default function MethaneIntensity() {
  const { apiCompanies, apiCategories, deps, empty } = usePageDeps();
  const { data, loading, error } = useQuery(() => fetchPage('intensity', apiCompanies, apiCategories), deps);
  const k = data?.kpis ?? {};
  const tr = data?.trend ?? [];
  const quarters = [...new Set(tr.map((r: any) => r.quarter))] as string[];
  const basins = [...new Set(tr.map((r: any) => r.basin))] as string[];
  const noBoe = !loading && !k.boe;
  return (
    <PageState loading={loading} error={error} empty={empty}>
      <div className="space-y-6">
        {noBoe && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          No production volumes: the activity data carries no PRODUCTION_BOE rows, so kg CH4 per BOE cannot be computed. Intensity is shown as methane tonnes and methane's share of CO2e.</div>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Methane" value={tch4(k.ch4)} icon={Activity} accent="border-cyan-300/50 bg-gradient-to-br from-cyan-50 to-sky-50" delta={`${tco2e(k.co2e)} total GHG`} deltaType="neutral" />
          <MetricCard title="Methane Share of CO2e" value={k.co2e ? share((k.ch4 * 28) / k.co2e) : '–'} icon={PieChart} accent="border-violet-300/50 bg-gradient-to-br from-violet-50 to-indigo-50" delta="CH4 × GWP 28 / total CO2e" deltaType="neutral" />
          <MetricCard title="Intensity" value={k.kgPerBoe == null ? '–' : `${Number(k.kgPerBoe).toFixed(3)} kg/BOE`} icon={Gauge} accent="border-emerald-300/50 bg-gradient-to-br from-emerald-50 to-green-50" delta="OGMP 2.0 target < 0.20 kg CH4/BOE" deltaType="neutral" />
          <MetricCard title="Facility-Quarters with Production" value={`${formatNumber(k.withBoe)} / ${formatNumber(k.rowsTotal)}`} icon={Building2} accent="border-amber-300/50 bg-gradient-to-br from-amber-50 to-yellow-50" delta="Denominator coverage" deltaType={k.withBoe ? 'neutral' : 'negative'} />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Methane by Basin and Quarter" subtitle="t CH4" className="lg:col-span-2">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 70, right: 20, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: quarters }, yAxis: { type: 'value', name: 't CH4' },
              series: basins.map((b) => ({ name: b, type: 'bar', stack: 'b', data: quarters.map((qq) => tr.find((r: any) => r.quarter === qq && r.basin === b)?.ch4 ?? null) })),
            }} style={{ height: 300 }} />
          </ChartCard>
          <ChartCard title="Methane by Basin" subtitle="t CH4, 24 months">
            <Bars rows={data?.byBasin ?? []} label="name" value="ch4" color="#7c3aed" height={240} format={tch4} />
          </ChartCard>
          <ChartCard title="Methane per Facility, by Type" subtitle="t CH4 per facility: where methane concentrates">
            <Bars rows={data?.byType ?? []} label="name" value="ch4PerFacility" color="#f59e0b" height={240} format={tch4} />
          </ChartCard>
          <ChartCard title="Facilities by Methane" subtitle="Largest first" className="lg:col-span-2">
            <DataTable data={data?.facilities ?? []} columns={[
              { key: 'facility', label: 'Facility' }, { key: 'basin', label: 'Basin' }, { key: 'type', label: 'Type' },
              { key: 'ch4', label: 'CH4 (t)', format: (v: any) => Number(v ?? 0).toFixed(2) }, { key: 'co2e', label: 'CO2e (t)', format: formatNumber },
              { key: 'ch4Share', label: 'CH4 share', format: share }, { key: 'kgPerBoe', label: 'kg CH4/BOE', format: (v: any) => (v == null ? 'no BOE' : Number(v).toFixed(3)) },
            ]} />
          </ChartCard>
        </div>
      </div>
    </PageState>
  );
}

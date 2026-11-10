import { usePageDeps } from '@/hooks/useFilters';
import { useQuery } from '@/hooks/useQuery';
import { fetchPage } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import MetricCard, { Activity, Gauge, Building2, Calendar } from '@/components/MetricCard';
import ChartCard from '@/components/ChartCard';
import DataTable from '@/components/DataTable';
import ReactECharts from '@/components/Chart';
import Bars from '@/components/Bars';
import PageState from '@/components/PageState';

const tco2e = (v: any) => (v == null ? '–' : `${formatNumber(Math.round(Number(v)))} t CO2e`);
const tch4 = (v: any) => (v == null ? '–' : `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} t CH4`);

export default function Inventory() {
  const { apiCompanies, apiCategories, deps, empty } = usePageDeps();
  const { data, loading, error } = useQuery(() => fetchPage('inventory', apiCompanies, apiCategories), deps);
  const k = data?.kpis ?? {};
  const trend = data?.trend ?? [];
  // Flare volumes pivoted to one series per flare facility.
  const flare = data?.flaring ?? [];
  const quarters = [...new Set(flare.map((r: any) => r.quarter))] as string[];
  const flares = [...new Set(flare.map((r: any) => r.facility))] as string[];
  const none = !loading && !k.co2e;
  return (
    <PageState loading={loading} error={error} empty={empty}>
      <div className="space-y-6">
        {none && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          No emission estimates: the selected SAP source has no EHS emission tables (SAP BW and SAP BDC carry none). Select ECC or S/4HANA on Data Sources.</div>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Total GHG" value={tco2e(k.co2e)} icon={Activity} accent="border-cyan-300/50 bg-gradient-to-br from-cyan-50 to-sky-50" delta={`${k.firstMonth ?? ''} to ${k.lastMonth ?? ''}`} deltaType="neutral" />
          <MetricCard title="Methane" value={tch4(k.ch4)} icon={Gauge} accent="border-violet-300/50 bg-gradient-to-br from-violet-50 to-indigo-50" delta={`${tco2e((k.ch4 ?? 0) * 28)} at GWP 28`} deltaType="neutral" />
          <MetricCard title="CO2 and N2O" value={`${formatNumber(k.co2)} t CO2`} icon={Calendar} accent="border-emerald-300/50 bg-gradient-to-br from-emerald-50 to-green-50" delta={`${Number(k.n2o ?? 0).toFixed(2)} t N2O`} deltaType="neutral" />
          <MetricCard title="Facilities" value={formatNumber(k.facilities)} icon={Building2} accent="border-amber-300/50 bg-gradient-to-br from-amber-50 to-yellow-50" delta={`${formatNumber(k.sources)} emission sources (SAP PM equipment)`} deltaType="neutral" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Emissions by Quarter and Gas" subtitle="t CO2e (CH4 × 28, N2O × 265)" className="lg:col-span-2">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 70, right: 20, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: trend.map((r: any) => r.quarter) }, yAxis: { type: 'value', name: 't CO2e' },
              series: [
                { name: 'CO2', type: 'bar', stack: 'g', data: trend.map((r: any) => r.co2), itemStyle: { color: '#0f766e' } },
                { name: 'CH4', type: 'bar', stack: 'g', data: trend.map((r: any) => r.ch4Co2e), itemStyle: { color: '#f59e0b' } },
                { name: 'N2O', type: 'bar', stack: 'g', data: trend.map((r: any) => r.n2oCo2e), itemStyle: { color: '#8b5cf6' } },
              ],
            }} style={{ height: 320 }} />
          </ChartCard>
          <ChartCard title="Emissions by Activity" subtitle="Combustion, venting, fugitives and flaring (SAP EHS activity data)">
            <Bars rows={data?.byActivity ?? []} label="name" value="co2e" color="#0f766e" height={260} format={tco2e} />
          </ChartCard>
          <ChartCard title="Emissions by Facility Type" subtitle="t CO2e">
            <Bars rows={data?.byType ?? []} label="name" value="co2e" color="#14b8a6" height={260} format={tco2e} />
          </ChartCard>
          <ChartCard title="Flaring & Venting: Flare Volume by Quarter" subtitle="Mscf flared per flare facility. No flaring plan is carried in the data, so quarters are compared with each other." className="lg:col-span-2">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 70, right: 20, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: quarters }, yAxis: { type: 'value', name: 'Mscf' },
              series: flares.map((fa) => ({ name: fa, type: 'line', smooth: true,
                data: quarters.map((qq) => flare.find((r: any) => r.quarter === qq && r.facility === fa)?.mscf ?? null) })),
            }} style={{ height: 300 }} />
          </ChartCard>
          <ChartCard title="Largest Emitting Facilities" subtitle="24 months, activity-based" className="lg:col-span-2">
            <DataTable data={data?.topFacilities ?? []} columns={[
              { key: 'facility', label: 'Facility' }, { key: 'name', label: 'Name' }, { key: 'basin', label: 'Basin' }, { key: 'type', label: 'Type' },
              { key: 'co2e', label: 'CO2e (t)', format: formatNumber }, { key: 'ch4', label: 'CH4 (t)', format: (v: any) => Number(v ?? 0).toFixed(2) },
              { key: 'co2', label: 'CO2 (t)', format: formatNumber }, { key: 'sources', label: 'Sources' },
            ]} />
          </ChartCard>
        </div>
      </div>
    </PageState>
  );
}

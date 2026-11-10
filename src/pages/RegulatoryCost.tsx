import { usePageDeps } from '@/hooks/useFilters';
import { useQuery } from '@/hooks/useQuery';
import { fetchPage } from '@/lib/api';
import { formatDollar, formatNumber } from '@/lib/utils';
import MetricCard, { CurrencyIcon, Gauge, Building2, FileText } from '@/components/MetricCard';
import ChartCard from '@/components/ChartCard';
import DataTable from '@/components/DataTable';
import ReactECharts from '@/components/Chart';
import Bars from '@/components/Bars';
import PageState from '@/components/PageState';

const tco2e = (v: any) => (v == null ? '–' : `${formatNumber(Math.round(Number(v)))} t CO2e`);

export default function RegulatoryCost() {
  const { apiCompanies, apiCategories, deps, empty } = usePageDeps();
  const { data, loading, error } = useQuery(() => fetchPage('regulatory-cost', apiCompanies, apiCategories), deps);
  const k = data?.kpis ?? {};
  const tr = data?.trend ?? [];
  return (
    <PageState loading={loading} error={error} empty={empty}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="EPA Waste Emissions Charge" value={formatDollar(k.wec)} icon={CurrencyIcon} accent="border-emerald-300/50 bg-gradient-to-br from-emerald-50 to-green-50"
            delta={`${tco2e(k.aboveThreshold)} above the 25,000 t/yr facility threshold`} deltaType="neutral" />
          <MetricCard title="Gross Carbon Exposure" value={formatDollar(k.grossCost)} icon={Gauge} accent="border-rose-300/50 bg-gradient-to-br from-rose-50 to-red-50"
            delta={`All ${tco2e(k.co2e)} × WEC rate (up to $${formatNumber(k.maxRate)}/t): what-if, not a charge`} deltaType="negative" />
          <MetricCard title="Headroom to Threshold" value={k.maxFacilityYear == null ? '–' : `${((k.maxFacilityYear / 25000) * 100).toFixed(1)}%`} icon={Building2} accent="border-cyan-300/50 bg-gradient-to-br from-cyan-50 to-sky-50"
            delta={`Largest facility-year: ${tco2e(k.maxFacilityYear)} of 25,000`} deltaType="neutral" />
          <MetricCard title="Facilities in Scope" value={formatNumber(k.facilities)} icon={FileText} accent="border-violet-300/50 bg-gradient-to-br from-violet-50 to-indigo-50"
            delta="EPA Subpart W reporters; EU methane regulation applies to EU-bound supply" deltaType="neutral" />
        </div>
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs text-sky-900">
          The WEC rate is $900/t (2024), $1,200/t (2025) and $1,500/t (2026+), charged on CO2e above 25,000 t/yr per facility. Every facility here sits below the
          threshold, so the WEC is zero; gross exposure shows the cost if measurement-based reporting (OOOOb, EU methane regulation at OGMP level 5) moved facilities over it.</div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Carbon Exposure by Quarter" subtitle="USD: gross exposure and WEC above threshold" className="lg:col-span-2">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 80, right: 20, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: tr.map((r: any) => r.quarter) }, yAxis: { type: 'value', axisLabel: { formatter: (v: number) => formatDollar(v) } },
              series: [
                { name: 'Gross exposure', type: 'bar', data: tr.map((r: any) => r.grossCost), itemStyle: { color: '#fda4af' } },
                { name: 'WEC', type: 'bar', data: tr.map((r: any) => r.wec), itemStyle: { color: '#be123c' } },
              ],
            }} style={{ height: 300 }} />
          </ChartCard>
          <ChartCard title="Exposure by Plant" subtitle="Gross carbon exposure, USD">
            <Bars rows={data?.byPlant ?? []} label="name" value="value" color="#be123c" height={240} />
          </ChartCard>
          <ChartCard title="By Year" subtitle="WEC rate, CO2e and exposure">
            <DataTable data={data?.byYear ?? []} columns={[
              { key: 'year', label: 'Year' }, { key: 'rate', label: 'WEC $/t', format: (v: any) => `$${formatNumber(v)}` }, { key: 'co2e', label: 'CO2e (t)', format: formatNumber },
              { key: 'grossCost', label: 'Gross exposure', format: formatDollar }, { key: 'wec', label: 'WEC', format: formatDollar },
            ]} />
          </ChartCard>
          <ChartCard title="Regulatory Submissions" subtitle="SAP EHS reports by program and year">
            <DataTable data={data?.byProgram ?? []} columns={[
              { key: 'name', label: 'Program' }, { key: 'year', label: 'Year' }, { key: 'facilities', label: 'Facilities' },
              { key: 'co2e', label: 'CO2e (t)', format: formatNumber }, { key: 'ch4', label: 'CH4 (t)', format: (v: any) => Number(v ?? 0).toFixed(1) },
              { key: 'lastSubmitted', label: 'Last submitted' },
            ]} />
          </ChartCard>
          <ChartCard title="Facilities by Exposure" subtitle="Largest first">
            <DataTable data={data?.topFacilities ?? []} columns={[
              { key: 'facility', label: 'Facility' }, { key: 'name', label: 'Name' }, { key: 'co2e', label: 'CO2e (t)', format: formatNumber },
              { key: 'grossCost', label: 'Gross exposure', format: formatDollar }, { key: 'wec', label: 'WEC', format: formatDollar },
            ]} />
          </ChartCard>
        </div>
      </div>
    </PageState>
  );
}

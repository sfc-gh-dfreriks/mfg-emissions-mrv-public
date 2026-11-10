import { usePageDeps } from '@/hooks/useFilters';
import { useQuery } from '@/hooks/useQuery';
import { fetchPage } from '@/lib/api';
import { formatDollar, formatNumber } from '@/lib/utils';
import MetricCard, { Activity, Gauge, TrendingDown, CurrencyIcon } from '@/components/MetricCard';
import ChartCard from '@/components/ChartCard';
import ReactECharts from '@/components/Chart';
import Bars from '@/components/Bars';
import PageState from '@/components/PageState';

const tco2e = (v: any) => (v == null ? '–' : `${formatNumber(Math.round(Number(v)))} t CO2e`);
const tch4 = (v: any) => (v == null ? '–' : `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} t CH4`);

export default function Overview() {
  const { apiCompanies, apiCategories, deps, empty } = usePageDeps();
  const { data, loading, error } = useQuery(() => fetchPage('overview', apiCompanies, apiCategories), deps);
  const k = data?.kpis ?? {};
  const trend = data?.trend ?? [];
  const se = k.superEvent;
  const cems = k.topCems;
  return (
    <PageState loading={loading} error={error} empty={empty}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="What We Emitted" value={tco2e(k.co2e)} icon={Activity} accent="border-cyan-300/50 bg-gradient-to-br from-cyan-50 to-sky-50"
            delta={`${tch4(k.ch4)} · ${formatNumber(k.facilities)} facilities, ${formatNumber(k.sources)} sources`} deltaType="neutral" />
          <MetricCard title="What We Reported" value={tco2e(k.reportedCo2e)} icon={Gauge} accent="border-violet-300/50 bg-gradient-to-br from-violet-50 to-indigo-50"
            delta="EPA Subpart W submissions from SAP EHS" deltaType="neutral" />
          <MetricCard title="Measurement Disagrees" value={cems ? `+${(cems.gap * 100).toFixed(0)}%` : '–'} icon={TrendingDown} accent="border-rose-300/50 bg-gradient-to-br from-rose-50 to-red-50"
            delta={cems ? `CEMS above estimate at ${cems.facilityId}` : 'No CEMS gap in the selection'} deltaType="negative" />
          <MetricCard title="Regulatory Exposure" value={formatDollar(k.carbonCost)} icon={CurrencyIcon} accent="border-amber-300/50 bg-gradient-to-br from-amber-50 to-yellow-50"
            delta={`Gross CO2e × WEC rate · ${formatDollar(k.wec)} WEC above threshold`} deltaType="neutral" />
        </div>
        {se && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-900">
          Satellite super-emitter at <b>{se.facility}</b>: {formatNumber(se.maxKgH)} kg/h CH4 first detected {se.firstDetected}, first repair completed {se.firstRepair ?? 'not yet'}
          {se.daysToRepair != null && <> ({se.daysToRepair} days), about {tch4(se.ch4TUntilRepair)} released in between</>}.</div>}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Emissions by Month" className="lg:col-span-2" subtitle="Activity-based estimates: CO2e and CH4">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 70, right: 60, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: trend.map((r: any) => r.month) },
              yAxis: [{ type: 'value', name: 't CO2e' }, { type: 'value', name: 't CH4' }],
              series: [
                { name: 'CO2e', type: 'bar', data: trend.map((r: any) => r.co2e), itemStyle: { color: '#a5f3fc' } },
                { name: 'CH4', type: 'line', yAxisIndex: 1, smooth: true, data: trend.map((r: any) => r.ch4?.toFixed?.(2)), itemStyle: { color: '#7c3aed' } },
              ],
            }} style={{ height: 320 }} />
          </ChartCard>
          <ChartCard title="Where Methane Is Escaping the Inventory" subtitle="t CH4 at stake: super-emitter release until repair, CEMS excess over estimate">
            <Bars rows={data?.issues ?? []} label="name" value="value" color="#ef4444" height={280} leftPad={230} format={tch4} />
          </ChartCard>
          <ChartCard title="Emissions by Plant" subtitle="t CO2e">
            <Bars rows={data?.byPlant ?? []} label="name" value="co2e" color="#29b5e8" height={280} format={tco2e} />
          </ChartCard>
          <ChartCard title="Emissions by Facility Type" subtitle="t CO2e">
            <Bars rows={data?.byType ?? []} label="name" value="co2e" color="#0f766e" height={260} format={tco2e} />
          </ChartCard>
          <ChartCard title="Emissions by Source System" subtitle="One canonical model across the selected SAP sources">
            <Bars rows={data?.bySource ?? []} label="name" value="co2e" color="#0ea5e9" height={260} format={tco2e} />
          </ChartCard>
        </div>
      </div>
    </PageState>
  );
}

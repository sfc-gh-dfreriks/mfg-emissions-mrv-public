import { usePageDeps } from '@/hooks/useFilters';
import { useQuery } from '@/hooks/useQuery';
import { fetchPage } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import MetricCard, { Activity, Gauge, TrendingUp, FileText } from '@/components/MetricCard';
import ChartCard from '@/components/ChartCard';
import DataTable from '@/components/DataTable';
import ReactECharts from '@/components/Chart';
import Bars from '@/components/Bars';
import PageState from '@/components/PageState';

const tco2e = (v: any) => (v == null ? '–' : `${formatNumber(Math.round(Number(v)))} t CO2e`);
const tch4 = (v: any) => (v == null ? '–' : `${Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 })} t CH4`);
const pct = (v: any) => (v == null ? '–' : `${Number(v) > 0 ? '+' : ''}${(Number(v) * 100).toFixed(1)}%`);

export default function MeasuredVsReported() {
  const { apiCompanies, apiCategories, deps, empty } = usePageDeps();
  const { data, loading, error } = useQuery(() => fetchPage('measured', apiCompanies, apiCategories), deps);
  const k = data?.kpis ?? {};
  const top = k.topCems;
  const annual = data?.annual ?? [];
  // CEMS gap per station and quarter, one line per station.
  const ct = data?.cemsTrend ?? [];
  const quarters = [...new Set(ct.map((r: any) => r.quarter))] as string[];
  const stations = [...new Set(ct.map((r: any) => r.facility))] as string[];
  return (
    <PageState loading={loading} error={error} empty={empty}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Largest CEMS Gap" value={top ? pct(top.gap) : '–'} icon={TrendingUp} accent="border-rose-300/50 bg-gradient-to-br from-rose-50 to-red-50"
            delta={top ? `${top.facilityId}: CEMS above activity-based estimate` : 'No CEMS station in the selection'} deltaType="negative" />
          <MetricCard title="Largest Satellite Plume" value={k.maxPlume == null ? '–' : `${formatNumber(k.maxPlume)} kg/h`} icon={Activity} accent="border-amber-300/50 bg-gradient-to-br from-amber-50 to-yellow-50"
            delta={`${formatNumber(k.superDetections)} of ${formatNumber(k.satDetections)} detections ≥ 100 kg/h (super-emitter)`} deltaType="negative" />
          <MetricCard title="Estimated Methane" value={tch4(k.ch4Est)} icon={Gauge} accent="border-cyan-300/50 bg-gradient-to-br from-cyan-50 to-sky-50" delta={`${formatNumber(k.cemsReadings)} CEMS readings`} deltaType="neutral" />
          <MetricCard title="Reported Methane" value={tch4(k.ch4Reported)} icon={FileText} accent="border-violet-300/50 bg-gradient-to-br from-violet-50 to-indigo-50" delta={`${tco2e(k.co2eReported)} in EPA Subpart W submissions`} deltaType="neutral" />
        </div>
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs text-sky-900">
          The CEMS gap is CEMS-measured methane over the activity-based estimate, minus one, averaged over the months with CEMS. A positive gap means
          measurement runs hotter than the estimate the inventory and the regulatory report are built on.</div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="CEMS vs Estimate, by Station" subtitle="CEMS methane above (below) the activity-based estimate, monthly average">
            <Bars rows={data?.cems ?? []} label="facilityId" value="gap" color="#ef4444" height={260} format={pct} />
          </ChartCard>
          <ChartCard title="CEMS Gap by Quarter" subtitle="Persistent or episodic? CEMS above estimate, per quarter">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis', valueFormatter: (v: number) => pct(v) }, legend: { top: 0, type: 'scroll' }, grid: { left: 60, right: 20, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: quarters }, yAxis: { type: 'value', axisLabel: { formatter: (v: number) => pct(v) } },
              series: stations.map((s) => ({ name: s, type: 'line', smooth: true, lineStyle: { width: s === top?.facilityId ? 3 : 1 },
                data: quarters.map((qq) => ct.find((r: any) => r.quarter === qq && r.facility === s)?.gap ?? null) })),
            }} style={{ height: 260 }} />
          </ChartCard>
          <ChartCard title="Estimated vs Reported, by Year" subtitle="t CO2e: activity-based inventory vs EPA Subpart W submission">
            <ReactECharts keepOrder option={{
              tooltip: { trigger: 'axis' }, legend: { top: 0 }, grid: { left: 70, right: 20, bottom: 30, top: 40 },
              xAxis: { type: 'category', data: annual.map((r: any) => r.year) }, yAxis: { type: 'value', name: 't CO2e' },
              series: [
                { name: 'Estimated', type: 'bar', data: annual.map((r: any) => r.estimated), itemStyle: { color: '#29b5e8' } },
                { name: 'Reported', type: 'bar', data: annual.map((r: any) => r.reported), itemStyle: { color: '#7c3aed' } },
              ],
            }} style={{ height: 280 }} />
          </ChartCard>
          <ChartCard title="Satellite Plume Detections" subtitle="GHGSat / Kayrros style, largest first">
            <DataTable data={data?.plumes ?? []} columns={[
              { key: 'facility', label: 'Facility' }, { key: 'detected', label: 'Detected' }, { key: 'source', label: 'Equipment' },
              { key: 'kgH', label: 'CH4 kg/h', format: (v: any) => Number(v).toFixed(1) }, { key: 'confidence', label: 'Confidence', format: (v: any) => Number(v).toFixed(2) },
              { key: 'class', label: 'Class' },
            ]} />
          </ChartCard>
          <ChartCard title="CEMS Stations" subtitle="Activity-based CH4 and the monthly CEMS gap" className="lg:col-span-2">
            <DataTable data={data?.cems ?? []} columns={[
              { key: 'facilityId', label: 'Facility' }, { key: 'name', label: 'Name' }, { key: 'estT', label: 'Estimated CH4 (t)', format: (v: any) => Number(v).toFixed(2) },
              { key: 'months', label: 'Months' }, { key: 'gap', label: 'CEMS above estimate', format: pct },
            ]} />
          </ChartCard>
        </div>
      </div>
    </PageState>
  );
}

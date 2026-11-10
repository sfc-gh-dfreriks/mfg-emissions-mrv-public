import { useFilters } from '@/hooks/useFilters';
import { useQuery } from '@/hooks/useQuery';
import { fetchPage } from '@/lib/api';
import { formatNumber, cn } from '@/lib/utils';
import MetricCard, { Activity, FileText, TrendingDown, Building2 } from '@/components/MetricCard';
import ChartCard from '@/components/ChartCard';
import DataTable from '@/components/DataTable';
import Bars from '@/components/Bars';
import PageState from '@/components/PageState';
import { OBJECT_LABEL } from '@/pages/FieldMapping';

export default function SourceCoverage() {
  // Coverage is about the source selection, not the sidebar filters.
  const { dataVersion } = useFilters();
  const { data, loading, error } = useQuery(() => fetchPage('coverage', [], []), [dataVersion]);
  const k = data?.kpis ?? {};
  return (
    <PageState loading={loading} error={error}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Canonical Objects" value={formatNumber(k.objects)} icon={FileText} accent="border-cyan-300/50 bg-gradient-to-br from-cyan-50 to-sky-50" delta={`${formatNumber(k.mapped)} source contributions`} deltaType="neutral" />
          <MetricCard title="Rows Unified" value={formatNumber(k.rowTotal)} icon={Activity} accent="border-emerald-300/50 bg-gradient-to-br from-emerald-50 to-green-50" delta={`from ${formatNumber(k.slots)} source slots`} deltaType="neutral" />
          <MetricCard title="Coverage Gaps" value={formatNumber(k.gaps)} icon={TrendingDown} accent="border-rose-300/50 bg-gradient-to-br from-rose-50 to-red-50" delta="Objects a selected system cannot supply" deltaType={k.gaps ? 'negative' : 'neutral'} />
          <MetricCard title="Slots Catalogued" value={formatNumber((data?.slots ?? []).length)} icon={Building2} accent="border-violet-300/50 bg-gradient-to-br from-violet-50 to-indigo-50"
            delta={`${formatNumber((data?.slots ?? []).filter((s: any) => s.enabled).length)} enabled`} deltaType="neutral" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Source Slots" subtitle="CONFIG.SOURCE_SLOT with the current selection">
            <div className="space-y-2">
              {(data?.slots ?? []).map((s: any) => (
                <div key={s.slot} className="flex items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-sm">
                  <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', s.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500')}>{s.enabled ? 'ON' : 'OFF'}</span>
                  <div className="min-w-0 flex-1"><div className="font-medium text-gray-900">{s.label}</div><div className="text-[11px] text-gray-500">{s.slot} · {s.kind} · {s.system}</div></div>
                  <span className="text-xs tabular-nums text-gray-600">{s.objects ? `${formatNumber(s.rowTotal)} rows` : s.enabled ? 'no rows' : 'not available yet'}</span>
                </div>
              ))}
            </div>
          </ChartCard>
          <ChartCard title="Rows by Canonical Object" subtitle="All selected sources">
            <Bars rows={(data?.byObject ?? []).map((r: any) => ({ ...r, name: OBJECT_LABEL[r.name] ?? r.name }))} label="name" value="value" color="#29b5e8" height={280} leftPad={200} format={formatNumber} />
          </ChartCard>
          <ChartCard title="Coverage Detail" subtitle="GOLD.MART_SOURCE_COVERAGE" className="lg:col-span-2">
            <DataTable data={data?.rows ?? []} columns={[
              { key: 'object', label: 'Object', format: (v: any) => OBJECT_LABEL[v] ?? v }, { key: 'slot', label: 'Slot' }, { key: 'system', label: 'System' },
              { key: 'rowCount', label: 'Rows', format: formatNumber }, { key: 'status', label: 'Status' }, { key: 'gapReason', label: 'Gap reason', format: (v: any) => v ?? '' },
            ]} />
          </ChartCard>
        </div>
      </div>
    </PageState>
  );
}

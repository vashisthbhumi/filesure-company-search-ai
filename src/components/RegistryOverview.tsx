import { BarChart3, MapPin } from 'lucide-react';
import { Company, CompanyStatus } from '../types/company';
import { getStatusBarClass, getStatusBadgeClass } from '../utils/format';

interface RegistryOverviewProps {
  companies: Company[];
  activeState: string;
  activeStatus: string;
  onFilterByState: (state: string) => void;
  onFilterByStatus: (status: CompanyStatus) => void;
}

const STATUS_ORDER: CompanyStatus[] = [
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
];

export function RegistryOverview({
  companies,
  activeState,
  activeStatus,
  onFilterByState,
  onFilterByStatus,
}: RegistryOverviewProps) {
  const total = companies.length;
  if (total === 0) return null;

  const stateCounts = new Map<string, number>();
  const statusCounts = new Map<CompanyStatus, number>();

  for (const c of companies) {
    stateCounts.set(c.state, (stateCounts.get(c.state) ?? 0) + 1);
    statusCounts.set(c.status, (statusCounts.get(c.status) ?? 0) + 1);
  }

  const statesSorted = Array.from(stateCounts.entries()).sort((a, b) => b[1] - a[1]);
  const maxStateCount = statesSorted[0]?.[1] ?? 1;

  return (
    <section
      id="overview"
      aria-labelledby="overview-heading"
      className="scroll-mt-24 pt-12 mt-12 border-t border-slate-200/80"
    >
      <div className="mb-6">
        <h2
          id="overview-heading"
          className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-purple-700 via-blue-700 to-teal-700 bg-clip-text text-transparent inline-block"
        >
          Dataset Overview
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Live breakdown across all {total} companies in the FileSure CSV. Click any state or status
          to filter the directory.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Status Distribution */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 text-white shadow-xs">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">Companies by Status</h3>
          </div>

          <div className="space-y-3">
            {STATUS_ORDER.map((status) => {
              const count = statusCounts.get(status) ?? 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const isActive = activeStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => onFilterByStatus(status)}
                  className={`group block w-full text-left rounded-xl p-2.5 -mx-2.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-50 via-blue-50 to-teal-50 ring-1 ring-inset ring-indigo-200'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                        status
                      )}`}
                    >
                      {status}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {count} <span className="font-normal text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getStatusBarClass(
                        status
                      )}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* State Distribution */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-xs">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">Companies by State</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
            {statesSorted.map(([stateName, count], idx) => {
              const barPct = Math.round((count / maxStateCount) * 100);
              const isActive = activeState === stateName;
              const barGradient =
                idx % 3 === 0
                  ? 'from-purple-600 to-indigo-500'
                  : idx % 3 === 1
                    ? 'from-blue-600 to-cyan-500'
                    : 'from-teal-500 to-emerald-500';

              return (
                <button
                  key={stateName}
                  type="button"
                  onClick={() => onFilterByState(stateName)}
                  className={`group block w-full text-left rounded-xl px-2.5 py-2 -mx-2.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-50 via-blue-50 to-teal-50 ring-1 ring-inset ring-indigo-200'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span
                      className={`font-medium truncate ${
                        isActive ? 'text-indigo-800' : 'text-slate-800 group-hover:text-indigo-700'
                      }`}
                    >
                      {stateName}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums shrink-0">
                      {count}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-500 ${
                        isActive ? 'opacity-100' : 'opacity-85 group-hover:opacity-100'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

import { Company, CompanyStatus } from '../types/company';
import { getStatusBarClass, getStatusTextClass } from '../utils/format';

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
      className="scroll-mt-24 pt-12 mt-12 border-t border-slate-200"
    >
      <div className="mb-6">
        <h2
          id="overview-heading"
          className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900"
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
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Companies by Status</h3>
          <div className="space-y-3.5">
            {STATUS_ORDER.map((status) => {
              const count = statusCounts.get(status) ?? 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const isActive = activeStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => onFilterByStatus(status)}
                  className={`group block w-full text-left rounded-lg p-2 -mx-2 transition-colors cursor-pointer ${
                    isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className={`font-medium ${getStatusTextClass(status)}`}>{status}</span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {count} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getStatusBarClass(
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
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Companies by State</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
            {statesSorted.map(([stateName, count]) => {
              const barPct = Math.round((count / maxStateCount) * 100);
              const isActive = activeState === stateName;
              return (
                <button
                  key={stateName}
                  type="button"
                  onClick={() => onFilterByState(stateName)}
                  className={`group block w-full text-left rounded-lg px-2 py-1.5 -mx-2 transition-colors cursor-pointer ${
                    isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span
                      className={`font-medium truncate ${
                        isActive ? 'text-blue-800' : 'text-slate-800 group-hover:text-blue-700'
                      }`}
                    >
                      {stateName}
                    </span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                      {count}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isActive ? 'bg-blue-700' : 'bg-slate-700 group-hover:bg-blue-600'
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

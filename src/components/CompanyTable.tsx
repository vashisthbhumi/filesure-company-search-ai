import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
} from 'lucide-react';
import { useState } from 'react';
import {
  Company,
  ScoredCompany,
  SortDirection,
  SortField,
} from '../types/company';
import {
  formatDate,
  formatINR,
  formatINRCompact,
  getStatusBadgeClass,
} from '../utils/format';

interface CompanyTableProps {
  items: ScoredCompany[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortChange: (field: SortField) => void;
  onSelectCompany: (company: Company) => void;
  selectedCin: string | null;
  hasSearchQuery: boolean;
  viewMode: 'cards' | 'table';
}

function SortIcon({
  field,
  activeField,
  direction,
}: {
  field: SortField;
  activeField: SortField;
  direction: SortDirection;
}) {
  if (field !== activeField) {
    return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />;
  }
  return direction === 'asc' ? (
    <ArrowUp className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
  );
}

export function CompanyTable({
  items,
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  sortField,
  sortDirection,
  onSortChange,
  onSelectCompany,
  selectedCin,
  hasSearchQuery,
  viewMode,
}: CompanyTableProps) {
  const [copiedCin, setCopiedCin] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startIdx = (page - 1) * pageSize + 1;
  const endIdx = Math.min(totalCount, page * pageSize);

  const handleCopyCin = async (e: React.MouseEvent, cin: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(cin);
      setCopiedCin(cin);
      window.setTimeout(() => {
        setCopiedCin((prev) => (prev === cin ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API unavailable in restricted frames
    }
  };

  const renderPagination = () => (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 sm:px-5 py-3 text-xs text-slate-600 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          Showing <strong className="font-semibold text-slate-900">{startIdx}</strong>–
          <strong className="font-semibold text-slate-900">{endIdx}</strong> of{' '}
          <strong className="font-semibold text-indigo-700">{totalCount}</strong>
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span className="text-slate-500">Rows</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </label>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-slate-700 disabled:hover:border-slate-200 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>
        <span className="inline-flex h-9 items-center rounded-lg bg-gradient-to-r from-purple-50 via-blue-50 to-teal-50 px-3 font-mono text-xs font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200/70 tabular-nums whitespace-nowrap">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-slate-700 disabled:hover:border-slate-200 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  // Stylish Cards View
  if (viewMode === 'cards') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => {
            const { company } = item;
            const isSelected = selectedCin === company.companyNumber;
            const cardAccent =
              company.status === 'Active'
                ? 'from-teal-500 to-emerald-400'
                : company.status === 'Amalgamated'
                  ? 'from-blue-600 to-indigo-500'
                  : company.status === 'Under Liquidation'
                    ? 'from-purple-600 to-violet-500'
                    : 'from-rose-500 to-pink-500';

            return (
              <div
                key={company.companyNumber}
                role="button"
                tabIndex={0}
                onClick={() => onSelectCompany(company)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCompany(company);
                  }
                }}
                style={{ animationDelay: `${Math.min(idx, 8) * 25}ms` }}
                className={`animate-fade-up group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white border p-5 text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-900/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                  isSelected
                    ? 'border-indigo-400 ring-2 ring-indigo-500/20 shadow-md'
                    : 'border-slate-200/90 hover:border-indigo-300'
                }`}
              >
                {/* Thin colorful top accent bar */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${cardAccent} opacity-80 group-hover:opacity-100 transition-opacity`}
                />

                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${getStatusBadgeClass(
                        company.status
                      )}`}
                    >
                      {company.status}
                    </span>

                    <ArrowUpRight
                      className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-3 text-[15px] font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug">
                    {company.name}
                  </h3>

                  {company.oldName && (
                    <p className="mt-1 text-xs text-slate-500 line-clamp-1">
                      Formerly:{' '}
                      <span className="font-medium text-purple-700">{company.oldName}</span>
                    </p>
                  )}

                  {hasSearchQuery && item.matchLabel && (
                    <p className="mt-1.5 inline-flex items-center rounded-md bg-gradient-to-r from-purple-50 to-blue-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
                      {item.matchLabel}
                    </p>
                  )}

                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 ring-1 ring-inset ring-slate-200/80">
                    <span className="font-mono text-[11px] font-medium text-slate-700 tabular-nums">
                      {company.companyNumber}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleCopyCin(e, company.companyNumber)}
                      title="Copy company number"
                      aria-label={`Copy ${company.companyNumber}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-indigo-700 transition-colors cursor-pointer"
                    >
                      {copiedCin === company.companyNumber ? (
                        <Check className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-end justify-between gap-3">
                  <div className="space-y-1 text-xs text-slate-600 min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <MapPin className="h-3.5 w-3.5 text-blue-500 shrink-0" aria-hidden="true" />
                      <span className="truncate font-medium text-slate-700">{company.state}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-purple-500 shrink-0" aria-hidden="true" />
                      <span>{formatDate(company.incorporated)}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-slate-400">Paid-up Capital</p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatINRCompact(company.paidUpCapitalInr)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {renderPagination()}
      </div>
    );
  }

  // Polished Table View
  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-gradient-to-r from-purple-50/70 via-blue-50/70 to-teal-50/70 text-xs font-semibold text-slate-700">
                <th className="py-3.5 pl-5 pr-3">
                  <button
                    type="button"
                    onClick={() => onSortChange('name')}
                    className="inline-flex items-center gap-1.5 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Company Name</span>
                    <SortIcon field="name" activeField={sortField} direction={sortDirection} />
                  </button>
                </th>
                <th className="py-3.5 px-3 whitespace-nowrap">Company Number (CIN)</th>
                <th className="py-3.5 px-3">
                  <button
                    type="button"
                    onClick={() => onSortChange('state')}
                    className="inline-flex items-center gap-1.5 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>State</span>
                    <SortIcon field="state" activeField={sortField} direction={sortDirection} />
                  </button>
                </th>
                <th className="py-3.5 px-3">
                  <button
                    type="button"
                    onClick={() => onSortChange('status')}
                    className="inline-flex items-center gap-1.5 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Status</span>
                    <SortIcon field="status" activeField={sortField} direction={sortDirection} />
                  </button>
                </th>
                <th className="py-3.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => onSortChange('incorporated')}
                    className="inline-flex items-center justify-end gap-1.5 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Incorporated</span>
                    <SortIcon
                      field="incorporated"
                      activeField={sortField}
                      direction={sortDirection}
                    />
                  </button>
                </th>
                <th className="py-3.5 pl-3 pr-5 text-right">
                  <button
                    type="button"
                    onClick={() => onSortChange('paidUpCapitalInr')}
                    className="inline-flex items-center justify-end gap-1.5 hover:text-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Paid-up Capital</span>
                    <SortIcon
                      field="paidUpCapitalInr"
                      activeField={sortField}
                      direction={sortDirection}
                    />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {items.map((item) => {
                const { company } = item;
                const isSelected = selectedCin === company.companyNumber;
                return (
                  <tr
                    key={company.companyNumber}
                    onClick={() => onSelectCompany(company)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectCompany(company);
                      }
                    }}
                    className={`group cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-indigo-50/70 ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-50/60 via-blue-50/50 to-teal-50/40'
                        : 'hover:bg-gradient-to-r hover:from-purple-50/40 hover:via-blue-50/40 hover:to-teal-50/30'
                    }`}
                  >
                    <td className="py-3.5 pl-5 pr-3 align-top max-w-[360px]">
                      <div className="font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug">
                        {company.name}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        {company.oldName && (
                          <span>
                            Formerly: <span className="font-medium text-purple-700">{company.oldName}</span>
                          </span>
                        )}
                        {hasSearchQuery && item.matchLabel && (
                          <span className="inline-flex items-center rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                            {item.matchLabel}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="font-mono text-xs text-slate-700 tabular-nums">
                          {company.companyNumber}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyCin(e, company.companyNumber)}
                          title="Copy company number"
                          aria-label={`Copy ${company.companyNumber}`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-white hover:text-indigo-700 transition-all cursor-pointer"
                        >
                          {copiedCin === company.companyNumber ? (
                            <Check className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap text-slate-700">
                      {company.state}
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                          company.status
                        )}`}
                      >
                        {company.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap text-right font-mono text-xs text-slate-600 tabular-nums">
                      {formatDate(company.incorporated)}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 align-top whitespace-nowrap text-right">
                      <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatINR(company.paidUpCapitalInr)}
                      </div>
                      <div className="font-mono text-[11px] text-teal-700 tabular-nums">
                        {formatINRCompact(company.paidUpCapitalInr)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Fallback Card Stack inside Table mode */}
        <div className="md:hidden divide-y divide-slate-100">
          {items.map((item) => {
            const { company } = item;
            const isSelected = selectedCin === company.companyNumber;
            return (
              <button
                key={company.companyNumber}
                type="button"
                onClick={() => onSelectCompany(company)}
                className={`w-full text-left px-4 py-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50/60'
                    : 'hover:bg-slate-50 active:bg-indigo-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <span className="font-semibold text-slate-900 leading-snug text-sm">
                    {company.name}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${getStatusBadgeClass(
                      company.status
                    )}`}
                  >
                    {company.status}
                  </span>
                </div>

                {company.oldName && (
                  <p className="mt-1 text-xs text-slate-500">
                    Formerly: <span className="font-medium text-purple-700">{company.oldName}</span>
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                  <span className="font-mono text-slate-700 tabular-nums">
                    {company.companyNumber}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>{company.state}</span>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 tabular-nums">
                    Inc. {formatDate(company.incorporated)}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINRCompact(company.paidUpCapitalInr)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {renderPagination()}
    </div>
  );
}

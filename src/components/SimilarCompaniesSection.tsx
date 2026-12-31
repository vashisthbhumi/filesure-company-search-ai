import { ArrowUpRight, Calendar, Download, GitBranch, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Company, ScoredCompany } from '../types/company';
import {
  formatDate,
  formatINRCompact,
  getStatusBadgeClass,
} from '../utils/format';

interface SimilarCompaniesSectionProps {
  items: ScoredCompany[];
  isTypoRecovery: boolean;
  query: string;
  onSelectCompany: (company: Company) => void;
  onDownloadSimilar: () => void;
}

const INITIAL_VISIBLE = 6;

export function SimilarCompaniesSection({
  items,
  isTypoRecovery,
  query,
  onSelectCompany,
  onDownloadSimilar,
}: SimilarCompaniesSectionProps) {
  const [showAll, setShowAll] = useState(false);

  if (items.length === 0) return null;

  const visibleItems = showAll ? items : items.slice(0, INITIAL_VISIBLE);
  const remaining = items.length - INITIAL_VISIBLE;

  return (
    <section
      aria-labelledby="similar-companies-heading"
      className="mt-10 rounded-2xl border border-indigo-100 bg-gradient-to-br from-purple-50/55 via-white to-teal-50/55 p-5 sm:p-7 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-blue-600 to-teal-500 text-white shadow-sm shadow-indigo-500/20">
            <GitBranch className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="similar-companies-heading"
              className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900"
            >
              {isTypoRecovery ? 'Close Spelling & Similar Matches' : 'Similar Companies'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isTypoRecovery
                ? `No exact match found for "${query}". Showing ${items.length} closest companies by spelling, former name, or CIN.`
                : `${items.length} related ${
                    items.length === 1 ? 'entity' : 'entities'
                  } sharing a similar name, brand group, or former name record.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDownloadSimilar}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 text-sm font-medium text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export similar CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleItems.map((item, idx) => {
          const { company } = item;
          return (
            <button
              key={company.companyNumber}
              type="button"
              onClick={() => onSelectCompany(company)}
              style={{ animationDelay: `${Math.min(idx, 6) * 30}ms` }}
              className="animate-fade-up group relative flex flex-col justify-between text-left bg-white border border-slate-200/90 rounded-2xl p-5 hover:border-purple-300 hover:shadow-lg hover:shadow-purple-900/8 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center rounded-md bg-gradient-to-r from-purple-50 via-blue-50 to-teal-50 px-2 py-0.5 text-[11px] font-semibold text-purple-800 ring-1 ring-inset ring-purple-200/70">
                    {item.matchLabel}
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-slate-300 group-hover:text-purple-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-2.5 text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug">
                  {company.name}
                </h3>

                {company.oldName && (
                  <p className="mt-1 text-xs text-slate-500 line-clamp-1">
                    Formerly:{' '}
                    <span className="font-medium text-purple-700">{company.oldName}</span>
                  </p>
                )}

                <p className="mt-2.5 inline-block rounded-md bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700 ring-1 ring-inset ring-slate-200/80 tabular-nums">
                  {company.companyNumber}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                      company.status
                    )}`}
                  >
                    {company.status}
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatINRCompact(company.paidUpCapitalInr)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 text-blue-500 shrink-0" aria-hidden="true" />
                    <span className="truncate">{company.state}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                    <Calendar className="h-3 w-3 text-teal-500 shrink-0" aria-hidden="true" />
                    <span>{formatDate(company.incorporated)}</span>
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {remaining > 0 && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-indigo-200 bg-white px-5 text-sm font-medium text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
          >
            {showAll ? 'Show fewer similar companies' : `Show ${remaining} more similar companies`}
          </button>
        </div>
      )}
    </section>
  );
}

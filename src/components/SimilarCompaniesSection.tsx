import { Download, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { Company, ScoredCompany } from '../types/company';
import { formatDate, formatINRCompact, getStatusTextClass } from '../utils/format';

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
      className="mt-10 pt-8 border-t border-slate-200"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-5">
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

        <button
          type="button"
          onClick={onDownloadSimilar}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Download className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>Export similar CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleItems.map((item) => {
          const { company } = item;
          return (
            <button
              key={company.companyNumber}
              type="button"
              onClick={() => onSelectCompany(company)}
              className="group flex flex-col justify-between text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-blue-700">{item.matchLabel}</p>
                  <ArrowUpRight
                    className="h-4 w-4 text-slate-400 group-hover:text-blue-700 transition-colors shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-1.5 text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                  {company.name}
                </h3>

                {company.oldName && (
                  <p className="mt-1 text-xs text-slate-500 line-clamp-1">
                    Formerly: <span className="text-slate-700">{company.oldName}</span>
                  </p>
                )}

                <p className="mt-2 font-mono text-xs text-slate-600 tabular-nums">
                  {company.companyNumber}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span>{company.state}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className={`font-medium ${getStatusTextClass(company.status)}`}>
                    {company.status}
                  </span>
                </div>
                <div className="font-mono text-slate-900 font-medium tabular-nums">
                  {formatINRCompact(company.paidUpCapitalInr)}
                </div>
              </div>

              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                Incorporated {formatDate(company.incorporated)}
              </p>
            </button>
          );
        })}
      </div>

      {remaining > 0 && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
          >
            {showAll ? 'Show fewer similar companies' : `Show ${remaining} more similar companies`}
          </button>
        </div>
      )}
    </section>
  );
}

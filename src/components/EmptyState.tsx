import { RotateCcw, SearchX } from 'lucide-react';

interface EmptyStateProps {
  query: string;
  stateFilter: string;
  statusFilter: string;
  hiddenByFiltersCount: number;
  didYouMean: string[];
  onApplySuggestion: (value: string) => void;
  onResetFilters: () => void;
  onClearAll: () => void;
}

const SAMPLE_SEARCHES = [
  { label: 'Bluepeak', description: 'brand name' },
  { label: 'Blupik Infra', description: 'spelling typo' },
  { label: 'Everline Foods', description: 'former name' },
  { label: 'U63241UP2023PTC100000', description: 'company number' },
];

export function EmptyState({
  query,
  stateFilter,
  statusFilter,
  hiddenByFiltersCount,
  didYouMean,
  onApplySuggestion,
  onResetFilters,
  onClearAll,
}: EmptyStateProps) {
  const hasFilters = stateFilter !== 'All' || statusFilter !== 'All';
  const filterSummary = [
    stateFilter !== 'All' ? stateFilter : null,
    statusFilter !== 'All' ? statusFilter : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="animate-fade-up bg-gradient-to-br from-purple-50/50 via-white to-teal-50/50 border border-indigo-100 rounded-2xl px-6 py-12 sm:px-10 text-center shadow-xs">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 via-blue-600 to-teal-500 text-white shadow-md shadow-indigo-500/20">
        <SearchX className="h-7 w-7" aria-hidden="true" />
      </div>

      <h3 className="mt-5 text-lg font-semibold text-slate-900">
        {query
          ? `No matching companies found for "${query}"`
          : 'No companies match your selected filters'}
      </h3>

      <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 leading-relaxed">
        {hiddenByFiltersCount > 0 && hasFilters ? (
          <>
            We found <strong className="font-semibold text-indigo-700">{hiddenByFiltersCount}</strong>{' '}
            {hiddenByFiltersCount === 1 ? 'company' : 'companies'} matching your search, but your
            active filters ({filterSummary}) are hiding {hiddenByFiltersCount === 1 ? 'it' : 'them'}.
          </>
        ) : hasFilters ? (
          <>
            No records matched inside {filterSummary}. Try widening your state or status filter, or
            check the spelling of the company name or CIN.
          </>
        ) : (
          <>
            We checked current names, former names, and 21-character company numbers across all 600
            records, including close spelling variations. Try a shorter keyword or verify the CIN.
          </>
        )}
      </p>

      {didYouMean.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-slate-500">Did you mean:</span>
          {didYouMean.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onApplySuggestion(suggestion)}
              className="rounded-lg border border-purple-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-purple-700 hover:bg-purple-50 hover:border-purple-300 shadow-xs transition-all cursor-pointer"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {hasFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 via-blue-600 to-teal-600 px-5 text-sm font-medium text-white shadow-sm hover:shadow-md hover:-translate-y-px transition-all cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>
              {hiddenByFiltersCount > 0
                ? 'Search across all states & statuses'
                : 'Reset filters'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-pointer"
        >
          Clear search and browse all
        </button>
      </div>

      <div className="mx-auto mt-8 max-w-2xl border-t border-indigo-100/80 pt-6 text-left">
        <p className="text-xs font-semibold text-slate-500 mb-3 text-center">
          Helpful search tips
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-600">
          <p>Enter a partial name like &ldquo;Kaveriya&rdquo; or &ldquo;Infra&rdquo; instead of the full legal title.</p>
          <p>Search former names such as &ldquo;Everline Foods Pvt Ltd&rdquo; to locate renamed entities.</p>
          <p>Paste a full CIN or the last 6 digits (e.g., &ldquo;100411&rdquo;) to jump straight to a record.</p>
          <p>Minor spelling mistakes like &ldquo;Vasundhbra&rdquo; or &ldquo;Falkonry&rdquo; are handled automatically.</p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs">
          <span className="text-slate-500">Try:</span>
          {SAMPLE_SEARCHES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => onApplySuggestion(sample.label)}
              className="text-indigo-700 hover:text-purple-700 hover:underline underline-offset-2 font-semibold cursor-pointer"
            >
              {sample.label}{' '}
              <span className="font-normal text-slate-500">({sample.description})</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

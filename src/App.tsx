import {
  AlertCircle,
  Check,
  Download,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CompanyDetailDrawer } from './components/CompanyDetailDrawer';
import { CompanyTable } from './components/CompanyTable';
import { EmptyState } from './components/EmptyState';
import { Header } from './components/Header';
import { RegistryOverview } from './components/RegistryOverview';
import { SimilarCompaniesSection } from './components/SimilarCompaniesSection';
import {
  Company,
  CompanyStatus,
  RelatedCompany,
  ScoredCompany,
  SortDirection,
  SortField,
} from './types/company';
import {
  buildSearchVocabulary,
  getRelatedCompanies,
  loadCompaniesFromCsv,
  searchCompanies,
} from './utils/companySearch';
import { exportCompaniesToCSV, slugifyFilename } from './utils/format';

const STATUS_TABS: Array<'All' | CompanyStatus> = [
  'All',
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
];

const QUICK_EXAMPLES = [
  { label: 'Bluepeak', hint: 'name' },
  { label: 'Blupik Infra', hint: 'typo' },
  { label: 'Everline Foods', hint: 'old name' },
  { label: 'U63241UP2023PTC100000', hint: 'CIN' },
];

export default function App() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | CompanyStatus>('All');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const directoryRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const fetchDataset = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await loadCompaniesFromCsv();
      setCompanies(data);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Failed to load company records from the CSV file.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDataset();
  }, [fetchDataset]);

  // Keyboard shortcut: "/" or Cmd/Ctrl+K focuses search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === '/' && !isTyping && !selectedCompany) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCompany]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const vocabulary = useMemo(() => buildSearchVocabulary(companies), [companies]);

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    for (const c of companies) {
      if (c.state) set.add(c.state);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [companies]);

  const datasetStats = useMemo(() => {
    let active = 0;
    let renamed = 0;
    for (const c of companies) {
      if (c.status === 'Active') active++;
      if (c.oldName) renamed++;
    }
    return {
      total: companies.length,
      active,
      renamed,
      states: availableStates.length,
    };
  }, [companies, availableStates.length]);

  const searchResults = useMemo(
    () => searchCompanies(companies, vocabulary, query, stateFilter, statusFilter),
    [companies, vocabulary, query, stateFilter, statusFilter]
  );

  // Switch default sort to relevance when user types a query
  const effectiveSortField: SortField =
    query.trim() && sortField === 'relevance' ? 'relevance' : sortField === 'relevance' ? 'name' : sortField;

  const sortedExactMatches = useMemo(() => {
    const list = [...searchResults.exactMatches];
    const dir = sortDirection === 'asc' ? 1 : -1;

    list.sort((a: ScoredCompany, b: ScoredCompany) => {
      switch (effectiveSortField) {
        case 'relevance':
          if (b.score !== a.score) return b.score - a.score;
          return a.company.name.localeCompare(b.company.name);
        case 'name':
          return a.company.name.localeCompare(b.company.name) * dir;
        case 'state':
          return a.company.state.localeCompare(b.company.state) * dir;
        case 'status':
          return a.company.status.localeCompare(b.company.status) * dir;
        case 'incorporated':
          return a.company.incorporated.localeCompare(b.company.incorporated) * dir;
        case 'paidUpCapitalInr':
          return (a.company.paidUpCapitalInr - b.company.paidUpCapitalInr) * dir;
        default:
          return 0;
      }
    });

    return list;
  }, [searchResults.exactMatches, effectiveSortField, sortDirection]);

  // Reset pagination when search/filters/sort change
  useEffect(() => {
    setPage(1);
  }, [query, stateFilter, statusFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(sortedExactMatches.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedExactMatches.slice(start, start + pageSize);
  }, [sortedExactMatches, safePage, pageSize]);

  const relatedForDrawer = useMemo(() => {
    if (!selectedCompany) return [];
    return getRelatedCompanies(selectedCompany, companies, 12);
  }, [selectedCompany, companies]);

  const exportableCompanies = useMemo(() => {
    if (sortedExactMatches.length > 0) {
      return sortedExactMatches.map((m) => m.company);
    }
    if (searchResults.similarMatches.length > 0) {
      return searchResults.similarMatches.map((m) => m.company);
    }
    return [];
  }, [sortedExactMatches, searchResults.similarMatches]);

  const hasActiveFilters = stateFilter !== 'All' || statusFilter !== 'All';
  const hasSearchQuery = query.trim().length > 0;

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim() && sortField !== 'relevance') {
      setSortField('relevance');
    } else if (!value.trim() && sortField === 'relevance') {
      setSortField('name');
      setSortDirection('asc');
    }
  };

  const handleSortChange = (field: SortField) => {
    if (field === 'relevance') {
      setSortField('relevance');
      setSortDirection('desc');
      return;
    }
    if (effectiveSortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(
        field === 'paidUpCapitalInr' || field === 'incorporated' ? 'desc' : 'asc'
      );
    }
  };

  const handleResetFilters = () => {
    setStateFilter('All');
    setStatusFilter('All');
  };

  const handleClearAll = () => {
    setQuery('');
    setStateFilter('All');
    setStatusFilter('All');
    setSortField('name');
    setSortDirection('asc');
    searchInputRef.current?.focus();
  };

  const handleApplySuggestion = (value: string) => {
    setQuery(value);
    setSortField('relevance');
    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDownloadCurrentCsv = () => {
    if (exportableCompanies.length === 0) return;
    const parts = ['filesure-companies'];
    if (query.trim()) parts.push(slugifyFilename(query.trim()));
    if (stateFilter !== 'All') parts.push(slugifyFilename(stateFilter));
    if (statusFilter !== 'All') parts.push(slugifyFilename(statusFilter));
    const filename = `${parts.join('-')}.csv`;
    exportCompaniesToCSV(exportableCompanies, filename);
    showToast(
      `Downloaded ${exportableCompanies.length} ${
        exportableCompanies.length === 1 ? 'company' : 'companies'
      } as CSV.`
    );
  };

  const handleDownloadSimilarCsv = () => {
    const rows = searchResults.similarMatches.map((m) => m.company);
    if (rows.length === 0) return;
    const slug = query.trim() ? `-${slugifyFilename(query.trim())}` : '';
    exportCompaniesToCSV(rows, `filesure-similar${slug}.csv`);
    showToast(`Downloaded ${rows.length} similar companies as CSV.`);
  };

  const handleDownloadAllCsv = () => {
    if (companies.length === 0) return;
    exportCompaniesToCSV(companies, 'filesure-all-600-companies.csv');
    showToast(`Downloaded all ${companies.length} companies as CSV.`);
  };

  const handleDownloadSingleRecord = (company: Company) => {
    exportCompaniesToCSV([company], `${slugifyFilename(company.companyNumber)}.csv`);
    showToast(`Downloaded record for ${company.name}.`);
  };

  const handleDownloadBundle = (company: Company, related: RelatedCompany[]) => {
    const list = [company, ...related.map((r) => r.company)];
    exportCompaniesToCSV(list, `filesure-${slugifyFilename(company.rootBrand)}-group.csv`);
    showToast(`Downloaded ${list.length} related records as CSV.`);
  };

  const handleOverviewStateClick = (stateName: string) => {
    setStateFilter((prev) => (prev === stateName ? 'All' : stateName));
    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOverviewStatusClick = (status: CompanyStatus) => {
    setStatusFilter((prev) => (prev === status ? 'All' : status));
    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: companies.length };
    for (const c of companies) {
      counts[c.status] = (counts[c.status] ?? 0) + 1;
    }
    return counts;
  }, [companies]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        onDownloadCsv={handleDownloadCurrentCsv}
        downloadCount={exportableCompanies.length}
        disabled={loading}
      />

      <main className="flex-1">
        {/* Hero Search Band */}
        <section
          id="search"
          aria-labelledby="hero-heading"
          className="border-b border-slate-200 bg-white"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-8 sm:pt-14 sm:pb-10">
            <div className="max-w-3xl">
              <h1
                id="hero-heading"
                className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-900 leading-[1.15] [text-wrap:balance]"
              >
                Indian Company Registry Search
              </h1>
              <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Look up companies by current name, former name, or 21-character CIN. Spelling
                mistakes are matched automatically, and similar companies appear separately.
              </p>
            </div>

            {/* Dominant Search Input */}
            <div className="mt-7 max-w-3xl">
              <label htmlFor="company-search-input" className="sr-only">
                Search by company name, former name, or company number
              </label>
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-4 h-5 w-5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="company-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder="Search by name, old name, or CIN (e.g., Bluepeak, Everline Foods, 100411)"
                  autoComplete="off"
                  spellCheck={false}
                  className="h-14 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-24 text-base text-slate-900 placeholder:text-slate-400 shadow-xs transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <div className="absolute right-3 flex items-center gap-1.5">
                  {query ? (
                    <button
                      type="button"
                      onClick={() => handleQueryChange('')}
                      aria-label="Clear search query"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <kbd className="hidden sm:inline-flex items-center justify-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-500">
                      /
                    </kbd>
                  )}
                </div>
              </div>

              {/* Clean unboxed quick examples */}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                <span>Try searching:</span>
                {QUICK_EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => handleApplySuggestion(ex.label)}
                    className="text-slate-700 hover:text-blue-700 hover:underline underline-offset-2 font-medium transition-colors cursor-pointer"
                  >
                    {ex.label}{' '}
                    <span className="font-normal text-slate-400">({ex.hint})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4-column Summary KPI Strip (unboxed, hairline separated) */}
            <div className="mt-9 pt-6 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-y-5 gap-x-6 sm:gap-x-10">
              <div>
                <p className="text-xs font-medium text-slate-500">Total Records</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {loading ? '—' : datasetStats.total}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Active Companies</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                  {loading ? '—' : datasetStats.active}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">With Former Name</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {loading ? '—' : datasetStats.renamed}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">States Covered</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {loading ? '—' : datasetStats.states}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Directory Section */}
        <section
          id="directory"
          ref={directoryRef}
          aria-labelledby="directory-heading"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
        >
          {/* Error Banner */}
          {loadError && (
            <div
              role="alert"
              className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Unable to load company dataset</p>
                  <p className="mt-0.5 text-red-800">{loadError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchDataset}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-red-700 px-4 text-sm font-medium text-white hover:bg-red-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                Retry
              </button>
            </div>
          )}

          {/* Filter & Status Toolbar */}
          <div className="flex flex-col gap-4 mb-5">
            {/* Row 1: Interactive Status Segmented Control */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div
                role="group"
                aria-label="Filter by company status"
                className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-200/70 p-1 -mx-1 px-1 sm:mx-0 sm:px-1"
              >
                {STATUS_TABS.map((status) => {
                  const isActive = statusFilter === status;
                  const count = statusCounts[status] ?? 0;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      aria-pressed={isActive}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>{status}</span>
                      {!loading && (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* State & Sort Selects */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 text-xs text-slate-500 mr-1">
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Filter</span>
                </div>

                <label htmlFor="state-filter" className="sr-only">
                  Filter by state
                </label>
                <select
                  id="state-filter"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 pr-8 text-sm text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                >
                  <option value="All">All States ({availableStates.length})</option>
                  {availableStates.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <label htmlFor="sort-select" className="sr-only">
                  Sort companies
                </label>
                <select
                  id="sort-select"
                  value={effectiveSortField}
                  onChange={(e) => handleSortChange(e.target.value as SortField)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 pr-8 text-sm text-slate-800 hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                >
                  {hasSearchQuery && <option value="relevance">Sort: Best match</option>}
                  <option value="name">Sort: Name</option>
                  <option value="incorporated">Sort: Incorporated date</option>
                  <option value="paidUpCapitalInr">Sort: Paid-up capital</option>
                  <option value="state">Sort: State</option>
                  <option value="status">Sort: Status</option>
                </select>

                {(hasActiveFilters || hasSearchQuery) && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Active Result Heading & Did-You-Mean Notice */}
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h2
                  id="directory-heading"
                  className="text-base sm:text-lg font-semibold text-slate-900"
                >
                  {hasSearchQuery ? 'Matching Companies' : 'Company Directory'}
                </h2>
                {!loading && (
                  <p className="text-sm text-slate-600 tabular-nums">
                    {sortedExactMatches.length}{' '}
                    {sortedExactMatches.length === 1 ? 'result' : 'results'}
                    {searchResults.similarMatches.length > 0 &&
                      ` · ${searchResults.similarMatches.length} similar`}
                    {hasActiveFilters && (
                      <>
                        {' '}
                        in{' '}
                        <span className="font-medium text-slate-800">
                          {[
                            stateFilter !== 'All' ? stateFilter : null,
                            statusFilter !== 'All' ? statusFilter : null,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </>
                    )}
                  </p>
                )}
              </div>

              {!loading && companies.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadAllCsv}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 hover:underline underline-offset-2 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download full CSV ({companies.length})</span>
                </button>
              )}
            </div>

            {/* Inline Did-you-mean suggestion banner */}
            {!loading && hasSearchQuery && searchResults.didYouMean.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-sm text-slate-700">
                <span>Did you mean:</span>
                {searchResults.didYouMean.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => handleApplySuggestion(suggestion)}
                    className="font-semibold text-blue-800 hover:underline underline-offset-2 cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
                {searchResults.hiddenByFiltersCount > 0 && hasActiveFilters && (
                  <>
                    <span aria-hidden="true" className="text-slate-300 mx-1">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-blue-800 hover:underline underline-offset-2 cursor-pointer"
                    >
                      {searchResults.hiddenByFiltersCount} more match in other states/statuses
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Loading Skeleton */}
          {loading && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="border-b border-slate-200 bg-slate-50 h-11 px-5 flex items-center gap-6">
                <div className="h-3 w-32 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-28 rounded bg-slate-200 animate-pulse hidden md:block" />
                <div className="h-3 w-20 rounded bg-slate-200 animate-pulse hidden md:block" />
              </div>
              <div className="divide-y divide-slate-100">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="px-5 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1 max-w-sm">
                      <div className="h-4 w-3/4 rounded bg-slate-200 animate-pulse" />
                      <div className="h-3 w-1/2 rounded bg-slate-100 animate-pulse" />
                    </div>
                    <div className="hidden md:block h-3 w-36 rounded bg-slate-100 animate-pulse" />
                    <div className="hidden md:block h-3 w-20 rounded bg-slate-100 animate-pulse" />
                    <div className="h-3 w-24 rounded bg-slate-200 animate-pulse" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Primary Results Table */}
          {!loading && !loadError && sortedExactMatches.length > 0 && (
            <CompanyTable
              items={paginatedItems}
              totalCount={sortedExactMatches.length}
              page={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              sortField={effectiveSortField}
              sortDirection={sortDirection}
              onSortChange={handleSortChange}
              onSelectCompany={setSelectedCompany}
              selectedCin={selectedCompany?.companyNumber ?? null}
              hasSearchQuery={hasSearchQuery}
            />
          )}

          {/* Typo Recovery Callout when 0 exact matches but close matches exist */}
          {!loading &&
            !loadError &&
            sortedExactMatches.length === 0 &&
            searchResults.similarMatches.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm text-amber-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    No exact match found for &ldquo;{query.trim()}&rdquo;
                  </p>
                  <p className="mt-0.5 text-amber-900">
                    Showing {searchResults.similarMatches.length} close spelling and similar
                    companies below. Click any card to inspect full details.
                    {searchResults.hiddenByFiltersCount > 0 && hasActiveFilters
                      ? ` (${searchResults.hiddenByFiltersCount} additional match hidden by active filters.)`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex h-9 items-center rounded-lg bg-amber-800 px-3 text-xs font-medium text-white hover:bg-amber-900 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex h-9 items-center rounded-lg border border-amber-300 bg-white px-3 text-xs font-medium text-amber-900 hover:bg-amber-100/70 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Browse all
                  </button>
                </div>
              </div>
            )}

          {/* Completely Empty State */}
          {!loading &&
            !loadError &&
            sortedExactMatches.length === 0 &&
            searchResults.similarMatches.length === 0 && (
              <EmptyState
                query={query.trim()}
                stateFilter={stateFilter}
                statusFilter={statusFilter}
                hiddenByFiltersCount={searchResults.hiddenByFiltersCount}
                didYouMean={searchResults.didYouMean}
                onApplySuggestion={handleApplySuggestion}
                onResetFilters={handleResetFilters}
                onClearAll={handleClearAll}
              />
            )}

          {/* Separate Similar Companies Section */}
          {!loading && !loadError && searchResults.similarMatches.length > 0 && (
            <SimilarCompaniesSection
              items={searchResults.similarMatches}
              isTypoRecovery={searchResults.isTypoRecovery}
              query={query.trim()}
              onSelectCompany={setSelectedCompany}
              onDownloadSimilar={handleDownloadSimilarCsv}
            />
          )}

          {/* Interactive Registry Overview */}
          {!loading && !loadError && companies.length > 0 && (
            <RegistryOverview
              companies={companies}
              activeState={stateFilter}
              activeStatus={statusFilter}
              onFilterByState={handleOverviewStateClick}
              onFilterByStatus={handleOverviewStatusClick}
            />
          )}
        </section>

        {/* About Section */}
        <section
          id="about"
          aria-labelledby="about-heading"
          className="scroll-mt-20 border-t border-slate-200 bg-white"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
              <div>
                <h2 id="about-heading" className="text-base font-semibold text-slate-900">
                  About FileSure
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  FileSure provides fast, client-side lookup over your uploaded dataset of 600
                  Indian company records. Every search, filter, and CSV export runs directly from
                  the source file in real time.
                </p>
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Typo-tolerant Matching
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Combines abbreviation expansion (Pvt/Ltd/Ind), Damerau-Levenshtein edit distance,
                  and phonetic similarity so misspelled names, former titles, and minor CIN typos
                  still locate the right entities.
                </p>
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Separate Similar Discovery
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Direct matches stay cleanly at the top while related companies — grouped by
                  spelling proximity, former-name cross-links, or shared brand prefix — are shown
                  separately with full key details.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <p>
            <strong className="font-semibold text-slate-700">FileSure</strong> · Indian Company
            Search Directory
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#search" className="hover:text-slate-900 transition-colors">
              Search
            </a>
            <a href="#directory" className="hover:text-slate-900 transition-colors">
              Directory
            </a>
            <a href="#overview" className="hover:text-slate-900 transition-colors">
              Overview
            </a>
            {companies.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadAllCsv}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Export CSV
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Detail Slide-Over Drawer */}
      <CompanyDetailDrawer
        company={selectedCompany}
        relatedCompanies={relatedForDrawer}
        onClose={() => setSelectedCompany(null)}
        onSelectCompany={setSelectedCompany}
        onDownloadRecord={handleDownloadSingleRecord}
        onDownloadBundle={handleDownloadBundle}
      />

      {/* Download Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <Check className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

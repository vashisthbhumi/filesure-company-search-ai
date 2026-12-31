import { ArrowUpRight, Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Company, RelatedCompany } from '../types/company';
import {
  formatDate,
  formatINR,
  formatINRCompact,
  getCompanyAgeYears,
  getEntityType,
  getStatusBadgeClass,
} from '../utils/format';

interface CompanyDetailDrawerProps {
  company: Company | null;
  relatedCompanies: RelatedCompany[];
  onClose: () => void;
  onSelectCompany: (company: Company) => void;
  onDownloadRecord: (company: Company) => void;
  onDownloadBundle: (company: Company, related: RelatedCompany[]) => void;
}

export function CompanyDetailDrawer({
  company,
  relatedCompanies,
  onClose,
  onSelectCompany,
  onDownloadRecord,
  onDownloadBundle,
}: CompanyDetailDrawerProps) {
  const [copiedCin, setCopiedCin] = useState(false);

  useEffect(() => {
    if (!company) return;
    setCopiedCin(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [company, onClose]);

  if (!company) return null;

  const ageYears = getCompanyAgeYears(company.incorporated);
  const entityType = getEntityType(company.companyNumber, company.name);

  const handleCopyCin = async () => {
    try {
      await navigator.clipboard.writeText(company.companyNumber);
      setCopiedCin(true);
      window.setTimeout(() => setCopiedCin(false), 1600);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="company-drawer-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close company details"
        onClick={onClose}
        className="animate-backdrop-in fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity cursor-default"
      />

      {/* Drawer panel */}
      <div className="animate-drawer-in relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl overflow-hidden">
        {/* Gradient Header */}
        <div className="relative filesure-hero-bg px-5 py-5 sm:px-6 text-white overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 filesure-grid-pattern opacity-35"
          />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur-sm">
                  {company.status}
                </span>
                <span className="text-blue-100/90">{entityType}</span>
              </div>
              <h2
                id="company-drawer-title"
                className="mt-2.5 text-lg sm:text-xl font-semibold text-white leading-snug break-words"
              >
                {company.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details panel"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-7">
          {/* CIN + Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl bg-gradient-to-r from-purple-50 via-blue-50 to-teal-50 border border-indigo-100 px-4 py-3.5">
            <div>
              <p className="text-xs font-medium text-indigo-700/80">Company Number (CIN)</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums select-all">
                {company.companyNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCin}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              {copiedCin ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  <span className="text-teal-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy CIN</span>
                </>
              )}
            </button>
          </div>

          {/* Core Details Grid */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Company Details</h3>
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200/90 overflow-hidden text-sm bg-white">
              <div className="grid grid-cols-3 gap-4 px-4 py-3">
                <dt className="text-slate-500">Former Name</dt>
                <dd className="col-span-2 text-slate-900 font-medium">
                  {company.oldName ? (
                    <span className="text-purple-800">{company.oldName}</span>
                  ) : (
                    <span className="text-slate-400 font-normal">None recorded</span>
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3 bg-slate-50/50">
                <dt className="text-slate-500">State</dt>
                <dd className="col-span-2 text-slate-900 font-medium">{company.state}</dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3">
                <dt className="text-slate-500">Incorporated</dt>
                <dd className="col-span-2 text-slate-900 tabular-nums">
                  {formatDate(company.incorporated)}{' '}
                  <span className="text-slate-500">
                    ({ageYears} {ageYears === 1 ? 'year' : 'years'} old)
                  </span>
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3 bg-slate-50/50">
                <dt className="text-slate-500">Status</dt>
                <dd className="col-span-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                      company.status
                    )}`}
                  >
                    {company.status}
                  </span>
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3">
                <dt className="text-slate-500">Paid-up Capital</dt>
                <dd className="col-span-2 font-mono text-slate-900 font-semibold tabular-nums">
                  {formatINR(company.paidUpCapitalInr)}{' '}
                  <span className="text-xs font-medium text-teal-700">
                    ({formatINRCompact(company.paidUpCapitalInr)})
                  </span>
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 px-4 py-3 bg-slate-50/50">
                <dt className="text-slate-500">Sector Keyword</dt>
                <dd className="col-span-2 text-slate-900">{company.sector}</dd>
              </div>
            </dl>
          </div>

          {/* Similar & Related Companies */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Similar &amp; Related Companies
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Matched by identical name, former name link, or shared group prefix.
                </p>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 tabular-nums shrink-0">
                {relatedCompanies.length} found
              </span>
            </div>

            {relatedCompanies.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-xs text-slate-600">
                No other companies in this dataset share the same name, former name, or group
                prefix.
              </p>
            ) : (
              <div className="space-y-2.5">
                {relatedCompanies.map(({ company: rel, reason }) => (
                  <button
                    key={rel.companyNumber}
                    type="button"
                    onClick={() => onSelectCompany(rel)}
                    className="group w-full text-left rounded-xl border border-slate-200 bg-white px-4 py-3.5 hover:border-indigo-300 hover:bg-gradient-to-r hover:from-purple-50/40 hover:via-blue-50/40 hover:to-teal-50/40 hover:shadow-sm transition-all cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug">
                        {rel.name}
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-purple-700">{reason}</p>
                    {rel.oldName && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Formerly: <span className="text-slate-700">{rel.oldName}</span>
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
                        <span className="font-mono tabular-nums">{rel.companyNumber}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{rel.state}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                            rel.status
                          )}`}
                        >
                          {rel.status}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatINRCompact(rel.paidUpCapitalInr)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5 border-t border-slate-200 bg-slate-50/90 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => onDownloadRecord(company)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 via-blue-600 to-teal-600 px-4 text-sm font-medium text-white shadow-sm hover:shadow-md hover:-translate-y-px transition-all cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download record CSV</span>
          </button>

          {relatedCompanies.length > 0 && (
            <button
              type="button"
              onClick={() => onDownloadBundle(company, relatedCompanies)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 text-sm font-medium text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Include similar ({relatedCompanies.length + 1})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

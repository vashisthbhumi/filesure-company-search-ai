import { ArrowUpRight, Check, Copy, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Company, RelatedCompany } from '../types/company';
import {
  formatDate,
  formatINR,
  formatINRCompact,
  getCompanyAgeYears,
  getEntityType,
  getStatusTextClass,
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
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] transition-opacity cursor-default"
      />

      {/* Drawer panel */}
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`font-semibold ${getStatusTextClass(company.status)}`}>
                {company.status}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-600">{entityType}</span>
            </div>
            <h2
              id="company-drawer-title"
              className="mt-1 text-lg sm:text-xl font-semibold text-slate-900 leading-snug break-words"
            >
              {company.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details panel"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-7">
          {/* CIN + Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3">
            <div>
              <p className="text-xs text-slate-500">Company Number (CIN)</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums select-all">
                {company.companyNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCin}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedCin ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-emerald-700">Copied</span>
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
            <dl className="divide-y divide-slate-100 border-t border-b border-slate-200 text-sm">
              <div className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-slate-500">Former Name</dt>
                <dd className="col-span-2 text-slate-900 font-medium">
                  {company.oldName || 'None recorded'}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-slate-500">State</dt>
                <dd className="col-span-2 text-slate-900">{company.state}</dd>
              </div>
              <div className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-slate-500">Incorporated</dt>
                <dd className="col-span-2 text-slate-900 tabular-nums">
                  {formatDate(company.incorporated)}{' '}
                  <span className="text-slate-500">
                    ({ageYears} {ageYears === 1 ? 'year' : 'years'} old)
                  </span>
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-slate-500">Status</dt>
                <dd className={`col-span-2 font-medium ${getStatusTextClass(company.status)}`}>
                  {company.status}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-slate-500">Paid-up Capital</dt>
                <dd className="col-span-2 font-mono text-slate-900 tabular-nums">
                  {formatINR(company.paidUpCapitalInr)}{' '}
                  <span className="text-xs text-slate-500">
                    ({formatINRCompact(company.paidUpCapitalInr)})
                  </span>
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4 py-3">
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
              <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                {relatedCompanies.length} found
              </span>
            </div>

            {relatedCompanies.length === 0 ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                No other companies in this dataset share the same name, former name, or group
                prefix.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {relatedCompanies.map(({ company: rel, reason }) => (
                  <button
                    key={rel.companyNumber}
                    type="button"
                    onClick={() => onSelectCompany(rel)}
                    className="group w-full text-left px-4 py-3.5 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                        {rel.name}
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-0.5 text-xs text-blue-700">{reason}</p>
                    {rel.oldName && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Formerly: <span className="text-slate-700">{rel.oldName}</span>
                      </p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                      <span className="font-mono tabular-nums">{rel.companyNumber}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>{rel.state}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className={`font-medium ${getStatusTextClass(rel.status)}`}>
                        {rel.status}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {formatINRCompact(rel.paidUpCapitalInr)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => onDownloadRecord(company)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download record CSV</span>
          </button>

          {relatedCompanies.length > 0 && (
            <button
              type="button"
              onClick={() => onDownloadBundle(company, relatedCompanies)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Include similar ({relatedCompanies.length + 1})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

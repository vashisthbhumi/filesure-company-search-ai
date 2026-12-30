import { Company, CompanyStatus } from '../types/company';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  return inrFormatter.format(amount);
}

export function formatINRCompact(amount: number): string {
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`;
  }
  return inrFormatter.format(amount);
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = parts[2];
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${day} ${MONTH_NAMES[monthIdx]} ${year}`;
}

export function getCompanyAgeYears(isoDate: string): number {
  const year = Number(isoDate.slice(0, 4));
  if (!Number.isFinite(year)) return 0;
  const currentYear = new Date().getFullYear();
  return Math.max(0, currentYear - year);
}

export function getStatusTextClass(status: CompanyStatus): string {
  switch (status) {
    case 'Active':
      return 'text-emerald-700';
    case 'Amalgamated':
      return 'text-blue-700';
    case 'Under Liquidation':
      return 'text-amber-700';
    case 'Strike Off':
      return 'text-red-700';
    default:
      return 'text-slate-700';
  }
}

export function getStatusBarClass(status: CompanyStatus): string {
  switch (status) {
    case 'Active':
      return 'bg-emerald-600';
    case 'Amalgamated':
      return 'bg-blue-600';
    case 'Under Liquidation':
      return 'bg-amber-600';
    case 'Strike Off':
      return 'bg-red-600';
    default:
      return 'bg-slate-500';
  }
}

export function getEntityType(companyNumber: string, name: string): string {
  if (companyNumber.includes('PTC') || /\bprivate\s+limited\b|\bpvt\b/i.test(name)) {
    return 'Private Limited Company';
  }
  if (companyNumber.includes('PLC') || /\blimited\b|\bltd\b/i.test(name)) {
    return 'Public Limited Company';
  }
  return 'Registered Entity';
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCompaniesToCSV(companies: Company[], filename: string): void {
  const headers = [
    'company_number',
    'name',
    'old_name',
    'state',
    'incorporated',
    'status',
    'paid_up_capital_inr',
  ];

  const rows = companies.map((c) =>
    [
      escapeCsvCell(c.companyNumber),
      escapeCsvCell(c.name),
      escapeCsvCell(c.oldName),
      escapeCsvCell(c.state),
      escapeCsvCell(c.incorporated),
      escapeCsvCell(c.status),
      escapeCsvCell(c.paidUpCapitalInr),
    ].join(',')
  );

  // Add UTF-8 BOM so Excel opens INR/text cleanly
  const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}\n`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function slugifyFilename(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

import { Download, Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  onDownloadCsv: () => void;
  downloadCount: number;
  disabled?: boolean;
}

const NAV_LINKS = [
  { href: '#search', label: 'Search' },
  { href: '#directory', label: 'Directory' },
  { href: '#overview', label: 'Overview' },
  { href: '#about', label: 'About' },
];

export function Header({ onDownloadCsv, downloadCount, disabled }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md shadow-[0_1px_0_rgba(148,163,184,0.22)]">
      {/* Subtle top-bar bottom accent hairline */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single wordmark element */}
        <a
          href="#search"
          className="font-display text-xl font-bold tracking-tight bg-gradient-to-r from-purple-700 via-blue-600 to-teal-600 bg-clip-text text-transparent whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 rounded"
        >
          FileSure
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-indigo-700 hover:border-indigo-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={disabled || downloadCount === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 via-blue-600 to-teal-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-blue-700/20 hover:shadow-md hover:shadow-indigo-600/25 hover:-translate-y-px active:translate-y-0 disabled:from-slate-300 disabled:via-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-purple-500/60 via-blue-500/60 to-teal-500/60"
      />

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden border-b border-slate-200 bg-white px-4 py-3 animate-fade-up"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-gradient-to-r hover:from-purple-50 hover:via-blue-50 hover:to-teal-50 hover:text-indigo-800 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

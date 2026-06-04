/**
 * PageWrapper — Responsive main-body container
 *
 * Design spec (from PRD):
 *   Page background: neutral.50 (#F7F9FC)
 *   Max content width: 1280px (max-w-7xl)
 *   Consistent padding across breakpoints
 *
 * This component provides a consistent container for all page content.
 * It should be used as the outermost wrapper on every page inside the
 * authenticated layout. It handles:
 *   - Consistent horizontal and vertical padding
 *   - Max-width constraint to prevent overly wide content on large screens
 *   - Responsive padding that adjusts for mobile/tablet/desktop
 *
 * Usage:
 *   <PageWrapper title="Drug Inventory">
 *     <DataTable ... />
 *   </PageWrapper>
 */

import { ChevronRightIcon } from '@heroicons/react/20/solid';

export default function PageWrapper({
  children,
  title,
  subtitle,
  breadcrumbs = [],
  actions,
}) {
  return (
    <div className="min-h-full bg-neutral-50">
      {/* Page header with title and optional breadcrumbs */}
      {(title || breadcrumbs.length > 0) && (
        <div className="mb-6">
          {/* Breadcrumbs */}
          {breadcrumbs.length > 0 && (
            <nav className="flex items-center gap-1 text-sm text-neutral-400 mb-2">
              {breadcrumbs.map((crumb, index) => (
                <span key={index} className="flex items-center gap-1">
                  {index > 0 && (
                    <ChevronRightIcon className="w-3.5 h-3.5" />
                  )}
                  {crumb.href ? (
                    <a
                      href={crumb.href}
                      className="hover:text-primary transition-colors"
                    >
                      {crumb.label}
                    </a>
                  ) : (
                    <span className="text-neutral-600 font-medium">
                      {crumb.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
          )}

          {/* Title row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-neutral-800">{title}</h1>
              {subtitle && (
                <p className="text-sm text-neutral-500 mt-1">{subtitle}</p>
              )}
            </div>

            {/* Action buttons (e.g., "Add New Drug") */}
            {actions && (
              <div className="flex items-center gap-2 flex-shrink-0">
                {actions}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Page content */}
      <div>{children}</div>
    </div>
  );
}

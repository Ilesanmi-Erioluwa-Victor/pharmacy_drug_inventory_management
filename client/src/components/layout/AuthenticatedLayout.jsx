import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

/**
 * AuthenticatedLayout — Shell for all authenticated pages
 *
 * Provides the consistent Navbar + Sidebar + content area layout that
 * surrounds every protected page in the application.
 *
 * Structure:
 *   ┌─────────────────────────────────────────┐
 *   │              Navbar (top)               │
 *   ├──────────┬──────────────────────────────┤
 *   │          │                              │
 *   │ Sidebar  │       Page Content           │
 *   │ (left)   │       (Outlet)              │
 *   │          │                              │
 *   └──────────┴──────────────────────────────┘
 *
 * On mobile (< lg breakpoint):
 *   - Sidebar is hidden by default
 *   - Hamburger icon in Navbar toggles the sidebar as an overlay
 *   - Clicking the backdrop closes the sidebar
 */

export default function AuthenticatedLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="h-screen flex flex-col bg-neutral-50 overflow-hidden">
      {/* Top navbar — always visible */}
      <Navbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

      {/* Body: sidebar + main content */}
      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Main content area */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="p-4 md:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

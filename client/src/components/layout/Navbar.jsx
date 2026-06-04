import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bars3Icon,
  BellIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';
import useAuth from '../../hooks/useAuth';

/**
 * Navbar — Top navigation bar
 *
 * Design spec (from PRD):
 *   Background: primary.dark (#102F54)
 *   Active sidebar item: primary.light with white text
 *
 * Layout:
 *   [☰ Hamburger]  [Page Title]  [Spacer]  [🔔 Alerts] [👤 Profile] [🚪 Logout]
 *
 * The hamburger icon toggles the mobile sidebar (controlled by parent via onMenuToggle).
 * The logout action calls AuthContext.logout() which clears localStorage and redirects.
 */

export default function Navbar({ onMenuToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = () => {
    setShowDropdown(false);
    logout();
  };

  return (
    <header className="bg-primary-dark text-white shadow-lg sticky top-0 z-30">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">

        {/* Left side: hamburger + brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-2 rounded-lg hover:bg-primary-light transition-colors"
            aria-label="Toggle sidebar"
          >
            <Bars3Icon className="w-6 h-6" />
          </button>

          <Link to="/dashboard" className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight hidden sm:block">
              {import.meta.env.VITE_PHARMACY_NAME || 'Pharmacy'}
            </span>
          </Link>
        </div>

        {/* Right side: alerts, profile, logout */}
        <div className="flex items-center gap-2">
          {/* Alert bell — clickable link to alerts page */}
          <Link
            to="/alerts/low-stock"
            className="relative p-2 rounded-lg hover:bg-primary-light transition-colors"
            title="View Alerts"
          >
            <BellIcon className="w-6 h-6" />
          </Link>

          {/* User dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center gap-2 p-2 rounded-lg hover:bg-primary-light transition-colors"
            >
              <UserCircleIcon className="w-7 h-7" />
              <span className="hidden md:block text-sm font-medium">
                {user?.fullName || 'User'}
              </span>
            </button>

            {/* Dropdown menu */}
            {showDropdown && (
              <>
                {/* Backdrop to close dropdown when clicking outside */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowDropdown(false)}
                />

                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-neutral-200 py-2 z-50">
                  {/* User info header */}
                  <div className="px-4 py-3 border-b border-neutral-100">
                    <p className="text-sm font-semibold text-neutral-800">
                      {user?.fullName}
                    </p>
                    <p className="text-xs text-neutral-500 capitalize">
                      {user?.role}
                    </p>
                  </div>

                  {/* Profile link */}
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      navigate('/profile');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors"
                  >
                    <UserCircleIcon className="w-5 h-5 text-neutral-400" />
                    My Profile
                  </button>

                  {/* Logout */}
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-status-danger hover:bg-red-50 transition-colors border-t border-neutral-100 mt-1"
                  >
                    <ArrowRightOnRectangleIcon className="w-5 h-5" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

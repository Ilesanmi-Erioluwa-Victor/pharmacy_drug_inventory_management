import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  HomeIcon,
  CubeIcon,
  ArrowUpTrayIcon,
  ArrowsRightLeftIcon,
  BeakerIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  TruckIcon,
  TagIcon,
  ChartBarIcon,
  UsersIcon,
  DocumentTextIcon,
  Cog6ToothIcon,
  UserCircleIcon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
} from "@heroicons/react/24/outline";
import useAuth from "../../hooks/useAuth";

const navConfig = {
  admin: [
    { label: "Dashboard", path: "/dashboard", icon: HomeIcon },
    { label: "Drug Inventory", path: "/drugs", icon: CubeIcon },
    { label: "Stock In", path: "/stock/in", icon: ArrowUpTrayIcon },
    {
      label: "Stock Adjustment",
      path: "/stock/adjust",
      icon: ArrowsRightLeftIcon,
    },
    { label: "Stock History", path: "/stock/history", icon: ClockIcon },
    { divider: true },
    { label: "New Dispensing", path: "/dispensing/new", icon: BeakerIcon },
    {
      label: "Dispensing History",
      path: "/dispensing",
      icon: ClipboardDocumentListIcon,
    },
    { divider: true },
    {
      label: "Low Stock Alerts",
      path: "/alerts/low-stock",
      icon: ExclamationTriangleIcon,
      badge: "lowStock",
    },
    {
      label: "Expiry Alerts",
      path: "/alerts/expiry",
      icon: ClockIcon,
      badge: "expiry",
    },
    { divider: true },
    { label: "Suppliers", path: "/suppliers", icon: TruckIcon },
    { label: "Categories", path: "/categories", icon: TagIcon },
    { divider: true },
    { label: "Reports", path: "/reports", icon: ChartBarIcon },
    { label: "User Management", path: "/admin/users", icon: UsersIcon },
    { label: "Audit Logs", path: "/admin/audit-logs", icon: DocumentTextIcon },
    { divider: true },
    { label: "My Profile", path: "/profile", icon: UserCircleIcon },
  ],

  pharmacist: [
    { label: "Dashboard", path: "/dashboard", icon: HomeIcon },
    { label: "Drug Inventory", path: "/drugs", icon: CubeIcon },
    { divider: true },
    { label: "Stock In", path: "/stock/in", icon: ArrowUpTrayIcon },
    { label: "Stock History", path: "/stock/history", icon: ClockIcon },
    { divider: true },
    { label: "New Dispensing", path: "/dispensing/new", icon: BeakerIcon },
    {
      label: "Dispensing History",
      path: "/dispensing",
      icon: ClipboardDocumentListIcon,
    },
    { divider: true },
    {
      label: "Low Stock Alerts",
      path: "/alerts/low-stock",
      icon: ExclamationTriangleIcon,
      badge: "lowStock",
    },
    {
      label: "Expiry Alerts",
      path: "/alerts/expiry",
      icon: ClockIcon,
      badge: "expiry",
    },
    { divider: true },
    { label: "Suppliers", path: "/suppliers", icon: TruckIcon },
    { divider: true },
    { label: "My Profile", path: "/profile", icon: UserCircleIcon },
  ],

  manager: [
    { label: "Dashboard", path: "/dashboard", icon: HomeIcon },
    { label: "Drug Inventory", path: "/drugs", icon: CubeIcon },
    { divider: true },
    {
      label: "Dispensing History",
      path: "/dispensing",
      icon: ClipboardDocumentListIcon,
    },
    { label: "Stock History", path: "/stock/history", icon: ClockIcon },
    { divider: true },
    {
      label: "Low Stock Alerts",
      path: "/alerts/low-stock",
      icon: ExclamationTriangleIcon,
      badge: "lowStock",
    },
    {
      label: "Expiry Alerts",
      path: "/alerts/expiry",
      icon: ClockIcon,
      badge: "expiry",
    },
    { divider: true },
    { label: "Reports", path: "/reports", icon: ChartBarIcon },
    { divider: true },
    { label: "My Profile", path: "/profile", icon: UserCircleIcon },
  ],
};

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Get navigation items for the current user's role, fallback to empty array
  const navItems = navConfig[user?.role] || navConfig.manager;

  return (
    <>
      {/* Mobile backdrop — clicking it closes the sidebar */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-screen w-64 bg-primary-dark text-white
          flex flex-col transition-transform duration-300 ease-in-out
          lg:sticky lg:top-0 lg:translate-x-0 lg:z-auto
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Sidebar header — logo + close button */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-primary-light/20">
          <NavLink
            to="/dashboard"
            className="flex items-center gap-2"
            onClick={onClose}
          >
            <CubeIcon className="w-8 h-8 text-accent" />
            <span className="text-lg font-bold tracking-tight">
              {import.meta.env.VITE_PHARMACY_NAME || "Pharmacy"}
            </span>
          </NavLink>

          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded hover:bg-primary-light transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
          {navItems.map((item, index) => {
            if (item.divider) {
              return (
                <div
                  key={`divider-${index}`}
                  className="border-t border-primary-light/15 my-3"
                />
              );
            }

            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path !== "/dashboard" &&
                location.pathname.startsWith(item.path));

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                  transition-colors duration-200 group
                  ${
                    isActive
                      ? "bg-primary-light text-white shadow-sm"
                      : "text-neutral-300 hover:bg-primary-light/50 hover:text-white"
                  }
                `}
              >
                <Icon
                  className={`w-5 h-5 flex-shrink-0 ${
                    isActive
                      ? "text-white"
                      : "text-neutral-400 group-hover:text-white"
                  }`}
                />
                <span className="flex-1">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar footer — role badge + logout */}
        <div className="mt-auto px-4 py-3 border-t border-primary-light/20">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center text-white text-sm font-bold">
              {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user?.fullName}
              </p>
              <p className="text-xs text-neutral-400 capitalize">
                {user?.role}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-neutral-300 hover:bg-primary-light/50 hover:text-white transition-colors"
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

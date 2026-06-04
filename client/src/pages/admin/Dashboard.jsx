import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CubeIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  ArrowUpTrayIcon,
} from '@heroicons/react/24/outline';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import useAuth from '../../hooks/useAuth';
import PageWrapper from '../../components/layout/PageWrapper';
import api from '../../api';

/**
 * Admin / Manager Dashboard
 *
 * Design spec (from PRD):
 *   Dashboard metric cards: white with colored left border accent
 *   Alert banners: amber for low-stock, red for expired
 *   Bar chart: dispensing transactions over last 14 days
 *   Pie chart: stock value distribution by category
 *   Recent dispensing transactions table (last 5)
 *   Recent stock movements table (last 5)
 *
 * Color mapping for stat card borders:
 *   Total Drugs:    primary.DEFAULT (#1B4F8A)
 *   Stock Value:    accent.DEFAULT  (#0F9D58)
 *   Low Stock:      warning.DEFAULT (#F4A800)
 *   Expired:        status.danger  (#DC3545)
 *   Today Sales:    status.info     (#0891B2)
 *   Today Revenue:  accent.DEFAULT  (#0F9D58)
 */

const PIE_COLORS = ['#1B4F8A', '#0F9D58', '#F4A800', '#DC3545', '#0891B2', '#2D72C8', '#C47F00'];

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [dispensingByDay, setDispensingByDay] = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [recentDispensing, setRecentDispensing] = useState([]);
  const [recentMovements, setRecentMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [summaryRes, dispensingRes, categoryRes, recentDispRes, recentMovRes] = await Promise.allSettled([
        api.get('/reports/summary'),
        api.get('/reports/dispensing-by-day?days=14'),
        api.get('/reports/category-breakdown'),
        api.get('/dispensing?limit=5'),
        api.get('/stock/history?limit=5'),
      ]);

      if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value.data.summary);
      if (dispensingRes.status === 'fulfilled') setDispensingByDay(dispensingRes.value.data.data);
      if (categoryRes.status === 'fulfilled') setCategoryBreakdown(categoryRes.value.data.categories);
      if (recentDispRes.status === 'fulfilled') setRecentDispensing(recentDispRes.value.data.dispensings);
      if (recentMovRes.status === 'fulfilled') setRecentMovements(recentMovRes.value.data.movements);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val) => `NGN ${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  // ─── Stat cards config ───────────────────────────────────────────────────

  const statCards = [
    {
      label: 'Total Drugs',
      value: summary?.totalDrugs ?? '—',
      icon: CubeIcon,
      borderColor: 'border-l-primary',
      textColor: 'text-primary',
      link: '/drugs',
    },
    {
      label: 'Total Stock Value',
      value: summary?.totalStockValue != null ? formatCurrency(summary.totalStockValue) : '—',
      icon: CurrencyDollarIcon,
      borderColor: 'border-l-accent',
      textColor: 'text-accent',
      link: '/reports',
    },
    {
      label: 'Low Stock',
      value: summary?.lowStockCount ?? '—',
      icon: ExclamationTriangleIcon,
      borderColor: 'border-l-warning',
      textColor: 'text-warning',
      link: '/alerts/low-stock',
      badge: summary?.lowStockCount > 0 ? 'warning' : null,
    },
    {
      label: 'Expired Drugs',
      value: summary?.expiredCount ?? '—',
      icon: ClockIcon,
      borderColor: 'border-l-status-danger',
      textColor: 'text-status-danger',
      link: '/alerts/expiry',
      badge: summary?.expiredCount > 0 ? 'danger' : null,
    },
    {
      label: "Today's Sales",
      value: summary?.todayDispensings ?? '—',
      icon: ArrowTrendingUpIcon,
      borderColor: 'border-l-status-info',
      textColor: 'text-status-info',
      link: '/dispensing',
    },
    {
      label: "Today's Revenue",
      value: summary?.todayRevenue != null ? formatCurrency(summary.todayRevenue) : '—',
      icon: ArrowUpTrayIcon,
      borderColor: 'border-l-accent',
      textColor: 'text-accent',
      link: '/reports',
    },
  ];

  // ─── Loading skeleton ────────────────────────────────────────────────────

  if (loading) {
    return (
      <PageWrapper title="Dashboard" subtitle="Welcome back">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-neutral-200 rounded w-24 mb-3" />
              <div className="h-8 bg-neutral-200 rounded w-32" />
            </div>
          ))}
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="Dashboard"
      subtitle={`Welcome back, ${user?.fullName}`}
    >
      {/* ─── Alert Banners ───────────────────────────────────────────────── */}
      {(summary?.lowStockCount > 0 || summary?.expiredCount > 0) && (
        <div className="space-y-3 mb-6">
          {summary?.expiredCount > 0 && (
            <Link
              to="/alerts/expiry"
              className="flex items-center gap-3 bg-red-50 border border-status-danger/20 rounded-xl px-5 py-3 hover:bg-red-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-status-danger/10 flex items-center justify-center">
                <ClockIcon className="w-5 h-5 text-status-danger" />
              </div>
              <p className="text-sm font-medium text-status-danger">
                {summary.expiredCount} drug(s) have expired — View Now
              </p>
            </Link>
          )}
          {summary?.lowStockCount > 0 && (
            <Link
              to="/alerts/low-stock"
              className="flex items-center gap-3 bg-warning-light border border-warning/20 rounded-xl px-5 py-3 hover:bg-warning/10 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-warning/10 flex items-center justify-center">
                <ExclamationTriangleIcon className="w-5 h-5 text-warning" />
              </div>
              <p className="text-sm font-medium text-warning-dark">
                {summary.lowStockCount} drug(s) are running low on stock — View Now
              </p>
            </Link>
          )}
        </div>
      )}

      {/* ─── Stat Cards Grid ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.link}
              className={`card p-5 border-l-4 ${card.borderColor} hover:shadow-md transition-shadow group`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-neutral-500">{card.label}</p>
                <Icon className={`w-5 h-5 ${card.textColor} opacity-60 group-hover:opacity-100 transition-opacity`} />
              </div>
              <div className="flex items-center gap-2">
                <p className={`text-2xl font-bold ${card.textColor}`}>{card.value}</p>
                {card.badge && (
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    card.badge === 'warning'
                      ? 'bg-warning-light text-warning-dark'
                      : 'bg-red-50 text-status-danger'
                  }`}>
                    !
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* ─── Charts Row ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

        {/* Bar chart: Dispensing trend (last 14 days) */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">
            Dispensing Trend (Last 14 Days)
          </h3>
          {dispensingByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={dispensingByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE4EE" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  tick={{ fontSize: 11, fill: '#5F7A96' }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#5F7A96' }} />
                <Tooltip
                  formatter={(val) => [`NGN ${Number(val).toLocaleString()}`, 'Revenue']}
                  labelFormatter={(d) => new Date(d).toLocaleDateString('en-GB')}
                  contentStyle={{ borderRadius: 8, border: '1px solid #DDE4EE' }}
                />
                <Bar dataKey="revenue" fill="#1B4F8A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-neutral-400 text-sm">
              No dispensing data available
            </div>
          )}
        </div>

        {/* Pie chart: Stock value by category */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">
            Stock Value by Category
          </h3>
          {categoryBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="totalValue"
                  nameKey="categoryName"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  innerRadius={50}
                  paddingAngle={2}
                  label={({ categoryName, percent }) =>
                    `${categoryName} (${(percent * 100).toFixed(0)}%)`
                  }
                  labelLine={{ strokeWidth: 1 }}
                >
                  {categoryBreakdown.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => [`NGN ${Number(val).toLocaleString()}`, 'Value']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #DDE4EE' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-neutral-400 text-sm">
              No category data available
            </div>
          )}
        </div>
      </div>

      {/* ─── Recent Tables Row ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent dispensing transactions */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
            <h3 className="text-sm font-semibold text-neutral-700">Recent Dispensing</h3>
            <Link to="/dispensing" className="text-xs text-primary hover:text-primary-light font-medium">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-5 py-3 text-left">Code</th>
                  <th className="px-5 py-3 text-left">Patient</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {recentDispensing.length > 0 ? (
                  recentDispensing.map((rec) => (
                    <tr key={rec._id} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-primary">{rec.dispensingCode}</td>
                      <td className="px-5 py-3 text-neutral-600">{rec.patientName}</td>
                      <td className="px-5 py-3 text-right font-medium">{formatCurrency(rec.totalAmount)}</td>
                      <td className="px-5 py-3 text-neutral-400">
                        {new Date(rec.date).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-neutral-400">
                      No dispensing records yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent stock movements */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
            <h3 className="text-sm font-semibold text-neutral-700">Recent Stock Movements</h3>
            <Link to="/stock/history" className="text-xs text-primary hover:text-primary-light font-medium">
              View All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-5 py-3 text-left">Drug</th>
                  <th className="px-5 py-3 text-left">Type</th>
                  <th className="px-5 py-3 text-right">Qty</th>
                  <th className="px-5 py-3 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {recentMovements.length > 0 ? (
                  recentMovements.map((mov) => (
                    <tr key={mov._id} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-neutral-700">
                        {mov.drug?.name || 'Unknown'}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                          mov.movementType === 'Stock In'
                            ? 'bg-accent-light text-accent-dark'
                            : mov.movementType === 'Stock Out'
                            ? 'bg-red-50 text-status-danger'
                            : 'bg-warning-light text-warning-dark'
                        }`}>
                          {mov.movementType}
                        </span>
                      </td>
                      <td className={`px-5 py-3 text-right font-medium ${
                        mov.quantity > 0 ? 'text-accent' : 'text-status-danger'
                      }`}>
                        {mov.quantity > 0 ? '+' : ''}{mov.quantity}
                      </td>
                      <td className="px-5 py-3 text-neutral-400">
                        {new Date(mov.date).toLocaleDateString('en-GB')}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-neutral-400">
                      No stock movements yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

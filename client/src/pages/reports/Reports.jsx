import { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  LineChart, Line,
} from 'recharts';
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

/**
 * Reports — Analytics dashboard with charts and PDF export (Admin + Manager)
 *
 * Defence note: This page provides management-level visibility into
 * pharmacy operations through interactive charts and downloadable reports.
 */
const COLORS = ['#1B4F8A', '#0F9D58', '#F4A800', '#DC3545', '#0891B2', '#2D72C8', '#C47F00'];

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [categoryData, setCategoryData] = useState([]);
  const [dispensingByDay, setDispensingByDay] = useState([]);
  const [topDispensed, setTopDispensed] = useState([]);

  useEffect(() => {
    Promise.allSettled([
      api.get('/reports/summary'),
      api.get('/reports/category-breakdown'),
      api.get('/reports/dispensing-by-day?days=30'),
      api.get('/reports/top-dispensed'),
    ])
      .then(([sumRes, catRes, dispRes, topRes]) => {
        if (sumRes.status === 'fulfilled') setSummary(sumRes.value.data.summary);
        if (catRes.status === 'fulfilled') setCategoryData(catRes.value.data.categories || []);
        if (dispRes.status === 'fulfilled') setDispensingByDay(dispRes.value.data.data || []);
        if (topRes.status === 'fulfilled') setTopDispensed(topRes.value.data.drugs || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const formatCurrency = (val) => `₦${Number(val || 0).toLocaleString()}`;

  const handleExport = async (type) => {
    try {
      const res = await api.get(`/reports/export/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to export report');
    }
  };

  if (loading) return <Spinner fullPage text="Loading reports..." />;

  return (
    <PageHeader
      title="Reports & Analytics"
      subtitle="Inventory and dispensing analytics"
      breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Reports' }]}
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          ['Total Drugs', summary?.totalDrugs ?? 0, 'text-primary'],
          ['Stock Value', formatCurrency(summary?.totalStockValue), 'text-accent'],
          ['Low Stock', summary?.lowStockCount ?? 0, 'text-warning'],
          ['Expired', summary?.expiredCount ?? 0, 'text-status-danger'],
        ].map(([label, value, color]) => (
          <div key={label} className="card p-4 text-center">
            <p className="text-sm text-neutral-500">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Dispensing by Day */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">Daily Dispensing Revenue (Last 30 Days)</h3>
          {dispensingByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={dispensingByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE4EE" />
                <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(val) => [formatCurrency(val), 'Revenue']} />
                <Line type="monotone" dataKey="revenue" stroke="#1B4F8A" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-neutral-400 text-sm">No data</div>}
        </div>

        {/* Top Dispensed */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">Top 10 Most Dispensed Drugs</h3>
          {topDispensed.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topDispensed} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE4EE" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="totalQuantity" fill="#0F9D58" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-neutral-400 text-sm">No data</div>}
        </div>

        {/* Category Breakdown Pie */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">Stock Value by Category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categoryData} dataKey="totalValue" nameKey="categoryName" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2}
                  label={({ categoryName, percent }) => `${categoryName} (${(percent * 100).toFixed(0)}%)`}>
                  {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(val) => [formatCurrency(val), 'Value']} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-neutral-400 text-sm">No data</div>}
        </div>

        {/* Category Bar */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">Drug Count by Category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE4EE" />
                <XAxis dataKey="categoryName" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="drugCount" fill="#1B4F8A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[280px] flex items-center justify-center text-neutral-400 text-sm">No data</div>}
        </div>
      </div>

      {/* Export Buttons */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-neutral-900 mb-4">Export Reports (PDF)</h3>
        <div className="flex flex-wrap gap-3">
          {[
            ['inventory', 'Full Inventory'],
            ['dispensing', 'Dispensing Report'],
            ['stock-movement', 'Stock Movement'],
            ['expiry', 'Expiry Report'],
          ].map(([key, label]) => (
            <Button key={key} variant="secondary" icon={ArrowDownTrayIcon} onClick={() => handleExport(key)}>
              {label}
            </Button>
          ))}
        </div>
      </div>
    </PageHeader>
  );
}

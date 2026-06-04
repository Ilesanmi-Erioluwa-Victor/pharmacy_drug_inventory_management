import { useState, useEffect } from 'react';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';
import api from '../../api';
import PageHeader from '../../components/common/PageHeader';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';

/**
 * AuditLogs — Admin-only audit trail viewer
 *
 * GET /audit?page=&limit=
 * Defence note: Audit logs record every significant system action for
 * accountability and regulatory compliance. They cannot be modified or deleted.
 */
export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/audit', { params: { page, limit: 15 } });
      setLogs(res.data.logs || res.data.auditLogs || res.data || []);
      setTotalPages(res.data.totalPages || 1);
    } catch { setLogs([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLogs(); }, [page]);

  const getActionBadge = (action) => {
    const lower = (action || '').toLowerCase();
    if (lower.includes('create') || lower.includes('add')) return 'bg-accent-light text-accent-dark';
    if (lower.includes('update') || lower.includes('edit')) return 'bg-primary/10 text-primary';
    if (lower.includes('delete') || lower.includes('deactivate')) return 'bg-red-50 text-status-danger';
    return 'bg-neutral-100 text-neutral-600';
  };

  return (
    <PageHeader
      title="Audit Logs"
      subtitle="System activity trail — cannot be modified or deleted"
      breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Audit Logs' }]}
    >
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : logs.length === 0 ? (
          <EmptyState icon={ClipboardDocumentListIcon} title="No audit logs" description="System activity will appear here." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200">
                    <th className="table-header text-left">User</th>
                    <th className="table-header text-left">Action</th>
                    <th className="table-header text-left">Target</th>
                    <th className="table-header text-left">Details</th>
                    <th className="table-header text-left">IP Address</th>
                    <th className="table-header text-left">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3 font-medium">{log.performedBy?.fullName || log.user?.fullName || 'System'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${getActionBadge(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-neutral-600">{log.targetModel || '—'} {log.targetId ? `(${String(log.targetId).slice(-6)})` : ''}</td>
                      <td className="px-4 py-3 text-neutral-500 max-w-xs truncate">{log.details || '—'}</td>
                      <td className="px-4 py-3 text-neutral-400 font-mono text-xs">{log.ipAddress || '—'}</td>
                      <td className="px-4 py-3 text-neutral-500 text-xs">{new Date(log.timestamp || log.createdAt).toLocaleString('en-GB')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </PageHeader>
  );
}

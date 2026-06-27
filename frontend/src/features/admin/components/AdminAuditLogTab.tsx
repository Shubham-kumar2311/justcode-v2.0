import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { FileText } from 'lucide-react';

export const AdminAuditLogTab: React.FC = () => {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', page],
    queryFn: async () => {
      const res = await api.get(`/admin/audit-logs?page=${page}&limit=20`);
      return res.data;
    }
  });

  if (isLoading) return <div className="flex-center">Loading audit logs...</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
        <FileText size={24} color="var(--accent-primary)" />
        <h2 style={{ margin: 0 }}>Audit Logs</h2>
      </div>

      <div className="table-container">
        <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
              <th style={{ padding: '1rem' }}>Timestamp</th>
              <th style={{ padding: '1rem' }}>Admin</th>
              <th style={{ padding: '1rem' }}>Action</th>
              <th style={{ padding: '1rem' }}>Resource</th>
              <th style={{ padding: '1rem' }}>Details</th>
              <th style={{ padding: '1rem' }}>IP</th>
            </tr>
          </thead>
          <tbody>
            {data?.data?.map((log: any) => (
              <tr key={log._id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{new Date(log.createdAt).toLocaleString()}</td>
                <td style={{ padding: '1rem', fontWeight: 600 }}>{log.userId?.username || 'System'}</td>
                <td style={{ padding: '1rem' }}>
                  <span className="badge" style={{ background: 'var(--bg-tertiary)' }}>{log.action}</span>
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{log.resource} {log.resourceId && `(${log.resourceId})`}</td>
                <td style={{ padding: '1rem' }}>
                  <pre style={{ margin: 0, fontSize: '0.8rem', background: 'transparent' }}>{JSON.stringify(log.details, null, 2)}</pre>
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{log.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '2rem' }}>
        <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Previous</button>
        <span className="flex-center">Page {page} of {data?.pagination?.totalPages}</span>
        <button className="btn btn-secondary" disabled={page === data?.pagination?.totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
    </div>
  );
};

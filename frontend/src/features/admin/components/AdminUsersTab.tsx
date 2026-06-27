import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Ban } from 'lucide-react';

export const AdminUsersTab: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, search],
    queryFn: async () => {
      const res = await api.get(`/admin/users?page=${page}&limit=20&search=${search}`);
      return res.data;
    }
  });

  const roleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string, role: string }) => {
      await api.put(`/admin/users/${id}/role`, { role });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] })
  });

  const banMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.put(`/admin/users/${id}/ban`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] })
  });

  if (isLoading) return <div className="flex-center">Loading users...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>User Management</h2>
        <input 
          type="text" 
          placeholder="Search username..." 
          className="input-field" 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '250px' }}
        />
      </div>

      <div className="table-container">
        <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
              <th style={{ padding: '1rem' }}>User</th>
              <th style={{ padding: '1rem' }}>Email</th>
              <th style={{ padding: '1rem' }}>Role</th>
              <th style={{ padding: '1rem' }}>Status</th>
              <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.data?.map((user: any) => (
              <tr key={user._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-tertiary)', overflow: 'hidden' }}>
                    {user.avatar && <img src={user.avatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  {user.username}
                </td>
                <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{user.email}</td>
                <td style={{ padding: '1rem' }}>
                  <select 
                    value={user.role} 
                    onChange={(e) => roleMutation.mutate({ id: user._id, role: e.target.value })}
                    className="input-field"
                    style={{ padding: '0.25rem', width: 'auto' }}
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td style={{ padding: '1rem' }}>
                  {user.isBanned ? <span style={{ color: 'var(--error)' }}>Banned</span> : <span style={{ color: 'var(--success)' }}>Active</span>}
                </td>
                <td style={{ padding: '1rem', textAlign: 'right' }}>
                  <button 
                    className="btn btn-secondary" 
                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', color: user.isBanned ? 'var(--success)' : 'var(--error)' }}
                    onClick={() => banMutation.mutate(user._id)}
                  >
                    <Ban size={14} style={{ marginRight: '0.25rem' }} />
                    {user.isBanned ? 'Unban' : 'Ban'}
                  </button>
                </td>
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

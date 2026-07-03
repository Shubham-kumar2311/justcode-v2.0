import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Database, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminProblemsTab: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-problems', page, search],
    queryFn: async () => {
      const res = await api.get(`/problems?page=${page}&limit=20&search=${search}`);
      return res.data;
    }
  });

  if (isLoading) return <div className="flex-center">Loading problems...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Database size={24} color="var(--accent-primary)" />
          <h2 style={{ margin: 0 }}>Problem Management</h2>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <input 
            type="text" 
            placeholder="Search problems..." 
            className="input-field" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '250px' }}
          />
          <button className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={16} /> New Problem
          </button>
        </div>
      </div>

      <div className="table-container">
        <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
              <th style={{ padding: '1rem' }}>ID</th>
              <th style={{ padding: '1rem' }}>Title</th>
              <th style={{ padding: '1rem' }}>Difficulty</th>
              <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.data?.map((problem: any) => (
              <tr key={problem._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{problem.frontendId ?? problem.id ?? problem.frontend_id ?? '—'}</td>
                <td style={{ padding: '1rem', fontWeight: 600 }}>
                  <Link to={`/problems/${problem._id}`} target="_blank" style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>
                    {(problem.frontendId ?? problem.id ?? problem.frontend_id) ? `${problem.frontendId ?? problem.id ?? problem.frontend_id}. ` : ''}{problem.title}
                  </Link>
                </td>
                <td style={{ padding: '1rem' }}>
                  <span className="badge" style={{ 
                    background: problem.difficulty === 'Easy' ? 'rgba(16, 185, 129, 0.1)' : 
                                problem.difficulty === 'Medium' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    color: problem.difficulty === 'Easy' ? 'var(--success)' : 
                           problem.difficulty === 'Medium' ? 'var(--warning)' : 'var(--error)'
                  }}>
                    {problem.difficulty}
                  </span>
                </td>
                <td style={{ padding: '1rem', textAlign: 'right' }}>
                  <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>
                    Edit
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

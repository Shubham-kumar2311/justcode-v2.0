import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Activity, Users, Database, Trophy, Server } from 'lucide-react';

export const AdminOverviewTab: React.FC = () => {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => {
      const res = await api.get('/admin/overview');
      return res.data.data;
    }
  });

  if (isLoading) return <div className="flex-center">Loading overview...</div>;

  return (
    <div>
      <h2 style={{ marginBottom: '2rem' }}>Platform Overview</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Users size={32} color="var(--accent-primary)" style={{ margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '2rem', margin: 0 }}>{stats?.totalUsers}</h3>
          <div style={{ color: 'var(--text-muted)' }}>Total Users</div>
        </div>
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Database size={32} color="var(--success)" style={{ margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '2rem', margin: 0 }}>{stats?.totalProblems}</h3>
          <div style={{ color: 'var(--text-muted)' }}>Total Problems</div>
        </div>
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Activity size={32} color="var(--warning)" style={{ margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '2rem', margin: 0 }}>{stats?.totalSubmissions}</h3>
          <div style={{ color: 'var(--text-muted)' }}>Total Submissions</div>
        </div>
        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
          <Trophy size={32} color="var(--error)" style={{ margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '2rem', margin: 0 }}>{stats?.activeContests}</h3>
          <div style={{ color: 'var(--text-muted)' }}>Active Contests</div>
        </div>
      </div>

      <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <Server size={24} color="var(--accent-primary)" />
        Judge Worker Queue Health
      </h3>
      <div className="table-container">
        <table className="glass-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Status</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Waiting</td><td>{stats?.queueHealth?.waiting || 0}</td></tr>
            <tr><td>Active</td><td>{stats?.queueHealth?.active || 0}</td></tr>
            <tr><td>Completed</td><td>{stats?.queueHealth?.completed || 0}</td></tr>
            <tr><td style={{ color: 'var(--error)' }}>Failed</td><td style={{ color: 'var(--error)' }}>{stats?.queueHealth?.failed || 0}</td></tr>
            <tr><td>Delayed</td><td>{stats?.queueHealth?.delayed || 0}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

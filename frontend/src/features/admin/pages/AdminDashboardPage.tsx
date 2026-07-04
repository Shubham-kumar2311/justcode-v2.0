import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { Shield, Activity, Users, Database, FileText, Trophy } from 'lucide-react';
import { AdminOverviewTab } from '../components/AdminOverviewTab';
import { AdminUsersTab } from '../components/AdminUsersTab';
import { AdminProblemsTab } from '../components/AdminProblemsTab';
import { AdminAuditLogTab } from '../components/AdminAuditLogTab';
import { AdminContestsTab } from '../components/AdminContestsTab';

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'problems' | 'contests' | 'audit'>('overview');

  // Authorization Check
  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <Shield size={36} color="var(--accent-primary)" />
        <h1 style={{ margin: 0, fontSize: '2.5rem' }}>Admin Dashboard</h1>
      </div>

      <div style={{ display: 'flex', gap: '2rem', height: 'calc(100vh - 200px)' }}>
        {/* Sidebar Nav */}
        <div style={{ width: '250px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button 
            className={`btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '1rem' }}
            onClick={() => setActiveTab('overview')}
          >
            <Activity size={20} /> Overview & Judge
          </button>
          <button 
            className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '1rem' }}
            onClick={() => setActiveTab('users')}
          >
            <Users size={20} /> User Management
          </button>
          <button 
            className={`btn ${activeTab === 'problems' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '1rem' }}
            onClick={() => setActiveTab('problems')}
          >
            <Database size={20} /> Problem Management
          </button>
          <button 
            className={`btn ${activeTab === 'audit' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '1rem' }}
            onClick={() => setActiveTab('audit')}
          >
            <FileText size={20} /> Audit Logs
          </button>
          <button 
            className={`btn ${activeTab === 'contests' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '1rem' }}
            onClick={() => setActiveTab('contests')}
          >
            <Trophy size={20} /> Contests
          </button>
        </div>

        {/* Tab Content */}
        <div className="glass-card" style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
          {activeTab === 'overview' && <AdminOverviewTab />}
          {activeTab === 'users' && <AdminUsersTab />}
          {activeTab === 'problems' && <AdminProblemsTab />}
          {activeTab === 'audit' && <AdminAuditLogTab />}
          {activeTab === 'contests' && <AdminContestsTab />}
        </div>
      </div>
    </div>
  );
};

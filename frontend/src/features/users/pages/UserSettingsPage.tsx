import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { Settings, Save, Code, Bell } from 'lucide-react';
import { Navigate } from 'react-router-dom';

export const UserSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    theme: 'vs-dark',
    editorFontSize: 14,
    editorTabSize: 2,
    emailNotifications: true,
    defaultLanguage: 'javascript'
  });

  const { data: settings, isLoading } = useQuery({
    queryKey: ['user-settings'],
    queryFn: async () => {
      const res = await api.get('/users/settings');
      return res.data.data;
    },
    enabled: !!user
  });

  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async (newSettings: typeof formData) => {
      const res = await api.put('/users/settings', newSettings);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-settings'] });
      alert('Settings updated successfully!');
    }
  });

  if (!user) return <Navigate to="/login" replace />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) return <div className="flex-center">Loading settings...</div>;

  return (
    <div className="container" style={{ paddingTop: '2rem', maxWidth: '800px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <Settings size={36} color="var(--accent-primary)" />
        <h1 style={{ margin: 0, fontSize: '2.5rem' }}>Settings</h1>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Editor Preferences */}
        <div className="glass-card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <Code size={24} color="var(--text-secondary)" />
            Editor Preferences
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Editor Theme</label>
              <select 
                className="input-field" 
                value={formData.theme} 
                onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
              >
                <option value="vs-dark">VS Dark</option>
                <option value="light">Light</option>
                <option value="hc-black">High Contrast</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Font Size (px)</label>
                <input 
                  type="number" 
                  className="input-field" 
                  min={10} max={30}
                  value={formData.editorFontSize}
                  onChange={(e) => setFormData({ ...formData, editorFontSize: parseInt(e.target.value) || 14 })}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Tab Size</label>
                <select 
                  className="input-field" 
                  value={formData.editorTabSize} 
                  onChange={(e) => setFormData({ ...formData, editorTabSize: parseInt(e.target.value) || 2 })}
                >
                  <option value={2}>2 Spaces</option>
                  <option value={4}>4 Spaces</option>
                  <option value={8}>8 Spaces</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Default Language</label>
              <select 
                className="input-field" 
                value={formData.defaultLanguage || 'javascript'} 
                onChange={(e) => {
                  const lang = e.target.value;
                  setFormData({ ...formData, defaultLanguage: lang });
                  try { localStorage.setItem('justcode_preferred_language', lang); } catch {}
                }}
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="c">C</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="glass-card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <Bell size={24} color="var(--text-secondary)" />
            Notifications
          </h2>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={formData.emailNotifications}
              onChange={(e) => setFormData({ ...formData, emailNotifications: e.target.checked })}
              style={{ width: '18px', height: '18px' }}
            />
            <span>Receive email notifications for important updates</span>
          </label>
        </div>

        <button 
          type="submit" 
          className="btn btn-primary" 
          style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          disabled={updateMutation.isPending}
        >
          <Save size={18} />
          {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
};

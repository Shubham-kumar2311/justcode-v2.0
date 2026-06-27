import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { List, Lock, Globe } from 'lucide-react';

export const PlaylistsPage: React.FC = () => {
  const { data: playlists, isLoading } = useQuery({
    queryKey: ['playlists'],
    queryFn: async () => {
      const res = await api.get('/playlists');
      return res.data.data;
    }
  });

  if (isLoading) return <div className="flex-center" style={{ minHeight: '50vh' }}>Loading...</div>;

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Playlists</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {playlists?.map((playlist: any) => (
          <div key={playlist._id} className="glass-card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{playlist.title}</h3>
              {playlist.isPublic ? <Globe size={16} color="var(--text-muted)" /> : <Lock size={16} color="var(--text-muted)" />}
            </div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem', minHeight: '2.7rem' }}>
              {playlist.description || 'No description provided.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <List size={14} /> {playlist.problemIds.length} Problems
              </span>
              {/* For MVP we don't have a detailed playlist page yet, but we could link to one */}
            </div>
          </div>
        ))}
        {playlists?.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem 0' }}>
            No playlists found.
          </div>
        )}
      </div>
    </div>
  );
};

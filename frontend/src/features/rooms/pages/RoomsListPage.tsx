import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Search, Plus, Users, Code2 } from 'lucide-react';
import { RoomModeBadge } from '../components/RoomModeBadge';
import { RoomStatusBadge } from '../components/RoomStatusBadge';

export const RoomsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  
  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ['public-rooms', search],
    queryFn: async () => {
      const res = await api.get('/rooms', { params: { visibility: 'public', search } });
      return res.data.data.rooms || [];
    }
  });

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 1.5rem', minHeight: 'calc(100vh - 64px - 80px)', maxWidth: '1100px', margin: '0 auto' }}>
      <div className="flex-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Coding Rooms</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Join public rooms to collaborate or compete.</p>
        </div>
        <button onClick={() => navigate('/rooms/create')} className="btn btn-primary flex items-center gap-2" style={{ padding: '0.6rem 1.25rem', borderRadius: '8px' }}>
          <Plus className="w-4 h-4" /> Create Room
        </button>
      </div>

      <div className="mb-6 flex gap-4">
        <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Search rooms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              paddingLeft: '2.5rem',
              paddingRight: '1rem',
              paddingTop: '0.55rem',
              paddingBottom: '0.55rem',
              width: '100%',
              borderRadius: '8px',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              fontSize: '0.9rem',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading rooms...</div>
      ) : rooms.length === 0 ? (
        <div style={{ padding: '3rem', textAlign: 'center', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-secondary)' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No public rooms found.</p>
          <button onClick={() => navigate('/rooms/create')} className="btn btn-secondary mt-4">Create one</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
          {rooms.map((room: any) => (
            <div key={room._id} className="glass-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', height: '100%', cursor: 'pointer' }} onClick={() => navigate(`/rooms/${room._id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <h3 style={{ fontWeight: 'bold', fontSize: '1.125rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: '0.5rem' }}>{room.title}</h3>
                <RoomModeBadge mode={room.mode} />
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                  <Code2 style={{ width: '16px', height: '16px' }} /> 
                  <span style={{ textTransform: 'capitalize' }}>{room.language}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                  <Users style={{ width: '16px', height: '16px' }} /> 
                  <span>{room.participantsCount || 0} / {room.settings?.maxParticipants || 10} participants</span>
                </div>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                 <RoomStatusBadge status={room.status} />
                 <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--accent-primary)' }}>Join &rarr;</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

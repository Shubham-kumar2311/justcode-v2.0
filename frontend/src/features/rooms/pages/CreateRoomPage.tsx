import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { toast } from 'react-hot-toast';

export const CreateRoomPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    title: '',
    language: 'javascript',
    mode: 'collaborative',
    visibility: 'public',
    maxParticipants: 10
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/rooms', data);
      return res.data.data;
    },
    onSuccess: (room) => {
      toast.success('Room created successfully!');
      queryClient.invalidateQueries({ queryKey: ['public-rooms'] });
      navigate(`/rooms/${room._id}`);
    },
    onError: (error: any) => {
      console.error('Create room error:', error);
      toast.error(error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to create room');
      console.error('Create room validation errors:', error.response?.data?.errors);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      title: formData.title,
      language: formData.language,
      mode: formData.mode,
      visibility: formData.visibility,
      settings: {
        maxParticipants: Number(formData.maxParticipants)
      }
    });
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 1.5rem', maxWidth: '600px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Create a Room</h1>
      
      <div className="glass-card" style={{ padding: '1.5rem' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Room Title</label>
            <input 
              required
              value={formData.title}
              onChange={e => setFormData(d => ({...d, title: e.target.value}))}
              placeholder="E.g., Interview Prep, Mock Contest..." 
              style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Language</label>
              <select 
                value={formData.language}
                onChange={e => setFormData(d => ({...d, language: e.target.value}))}
                style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Mode</label>
              <select 
                value={formData.mode}
                onChange={e => setFormData(d => ({...d, mode: e.target.value}))}
                style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              >
                <option value="collaborative">Collaborative</option>
                <option value="interview">Mock Interview</option>
                <option value="contest">Contest</option>
                <option value="classroom">Classroom</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Visibility</label>
              <select 
                value={formData.visibility}
                onChange={e => setFormData(d => ({...d, visibility: e.target.value}))}
                style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              >
                <option value="public">Public</option>
                <option value="private">Private (Invite only)</option>
                <option value="unlisted">Unlisted (Link only)</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Max Participants</label>
              <input 
                type="number"
                min="2"
                max="50"
                value={formData.maxParticipants}
                onChange={e => setFormData(d => ({...d, maxParticipants: parseInt(e.target.value)}))}
                style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={mutation.isPending}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', fontSize: '1rem', fontWeight: 600, marginTop: '1rem' }}
          >
            {mutation.isPending ? 'Creating...' : 'Create Room'}
          </button>
        </form>
      </div>
    </div>
  );
};

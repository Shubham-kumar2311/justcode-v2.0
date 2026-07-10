import React from 'react';
import { PresenceIndicator } from './PresenceIndicator';
import { Eye } from 'lucide-react';

interface ParticipantsListProps {
  participants: any[];
  canFollowParticipant: boolean;
  onFollow: (userId: string) => void;
  followingUserId: string | null;
}

export const ParticipantsList: React.FC<ParticipantsListProps> = ({ 
  participants, canFollowParticipant, onFollow, followingUserId 
}) => {
  return (
    <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'var(--bg-secondary)', height: '100%', overflowY: 'auto' }}>
      <h3 style={{ fontWeight: 600, fontSize: '0.875rem', margin: 0 }}>Participants ({participants.length})</h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {participants.map(p => (
          <div key={p.userId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
               <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: p.isOnline ? 'var(--success)' : 'var(--text-muted)' }} />
               <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)' }}>{p.username || p.userId}</span>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                {p.role}
              </span>
              
              {canFollowParticipant && p.isOnline && (
                <button 
                  onClick={() => onFollow?.(p.userId)}
                  className="btn btn-secondary"
                  style={{ padding: '0.2rem', borderRadius: '4px', backgroundColor: followingUserId === p.userId ? 'var(--bg-surface-hover)' : 'transparent', border: 'none', cursor: 'pointer' }}
                  title={followingUserId === p.userId ? "Unfollow" : "Follow cursor"}
                >
                  <Eye style={{ width: '14px', height: '14px', color: followingUserId === p.userId ? 'var(--accent-primary)' : 'var(--text-muted)' }} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

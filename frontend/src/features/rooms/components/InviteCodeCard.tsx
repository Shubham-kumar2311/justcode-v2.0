import React from 'react';
import { Copy, RefreshCw, XCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface InviteCodeCardProps {
  inviteCode: string;
  canManageRoom: boolean;
  onRegenerate: () => void;
  onRevoke: () => void;
}

export const InviteCodeCard: React.FC<InviteCodeCardProps> = ({ inviteCode, canManageRoom, onRegenerate, onRevoke }) => {
  const inviteUrl = `${window.location.origin}/rooms/join/${inviteCode}`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  return (
    <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-secondary)' }}>
      <h3 style={{ fontWeight: 600, fontSize: '0.875rem', margin: 0 }}>Room Invite</h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Invite Code</label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input 
            value={inviteCode || ''} 
            readOnly 
            style={{ fontFamily: 'var(--font-mono)', flex: 1, padding: '0.25rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }} 
          />
          <button 
            onClick={() => copyToClipboard(inviteCode)}
            className="btn btn-secondary"
            style={{ width: '32px', height: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px' }}
          >
            <Copy style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Invite Link</label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input 
            value={inviteUrl} 
            readOnly 
            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', flex: 1, padding: '0.25rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }} 
          />
          <button 
            onClick={() => copyToClipboard(inviteUrl)}
            className="btn btn-secondary"
            style={{ width: '32px', height: '32px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px' }}
          >
            <Copy style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>

      {canManageRoom && (
        <div style={{ display: 'flex', gap: '0.5rem', paddingTop: '0.5rem' }}>
          <button onClick={onRegenerate} className="btn" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', padding: '0.4rem', fontSize: '0.8rem', border: '1px solid var(--border-color)' }}>
            <RefreshCw style={{ width: '14px', height: '14px' }} /> Regenerate
          </button>
          <button onClick={onRevoke} className="btn" style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', padding: '0.4rem', fontSize: '0.8rem', color: 'var(--error)', border: '1px solid var(--border-color)' }}>
            <XCircle style={{ width: '14px', height: '14px' }} /> Revoke
          </button>
        </div>
      )}
    </div>
  );
};

import React, { useState, useRef, useEffect } from 'react';
import { useRoomChat } from '../hooks/useRoomChat';
import { useRoomSocket } from '../hooks/useRoomSocket';
import { useAuth } from '../../../context/AuthContext';
import { Send, Users } from 'lucide-react';

interface RoomChatProps {
  roomId: string;
  canChat: boolean;
}

export const RoomChat: React.FC<RoomChatProps> = ({ roomId, canChat }) => {
  const { messages, sendMessage, isSending } = useRoomChat(roomId);
  const { isConnected } = useRoomSocket();
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !canChat) return;
    sendMessage(content);
    setContent('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
      <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '0.875rem' }}>
        <Users style={{ width: '16px', height: '16px' }} />
        Room Chat
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {messages.map((msg, idx) => {
          const isMe = msg.userId === user?._id;
          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{msg.username}</span>
              <div style={{ 
                padding: '0.5rem 0.75rem', 
                borderRadius: '8px', 
                fontSize: '0.875rem',
                backgroundColor: isMe ? 'var(--accent-primary)' : 'var(--bg-primary)',
                color: isMe ? '#fff' : 'var(--text-primary)',
                border: isMe ? 'none' : '1px solid var(--border-color)',
                maxWidth: '90%',
                wordBreak: 'break-word'
              }}>
                {msg.content}
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      <div style={{ padding: '0.75rem', borderTop: '1px solid var(--border-color)', background: 'var(--bg-primary)' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
          <input 
            type="text"
            value={content}
            onChange={e => setContent(e.target.value)}
            disabled={!canChat || !isConnected || isSending}
            placeholder={canChat ? "Type a message..." : "Chat is disabled"}
            style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.875rem', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
          />
          <button 
            type="submit"
            disabled={!content.trim() || !canChat || !isConnected || isSending}
            className="btn btn-primary"
            style={{ padding: '0 0.75rem', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Send style={{ width: '14px', height: '14px' }} />
          </button>
        </form>
      </div>
    </div>
  );
};

import { useState, useEffect, useCallback } from 'react';
import { roomSocket } from '../../../lib/roomSocket';

export interface ChatMessage {
  id: string;
  userId?: string;
  username?: string;
  content: string;
  type: 'message' | 'system';
  createdAt: string;
}

export const useRoomChat = (roomId: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (!roomId) return;

    const handleHistory = (data: { messages: ChatMessage[] }) => {
      if (data?.messages) setMessages(data.messages);
    };

    const handleNewMessage = (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    };

    roomSocket.on('chat-history', handleHistory);
    roomSocket.on('chat-message', handleNewMessage);

    // Request history directly via socket event (no data payload)
    roomSocket.getSocket().emit('chat-history', (res: any) => {
      // history delivered via the 'chat-history' socket event we're already listening to
    });

    // Also pick up chat history from reconnect/join session
    const handleRestore = (e: any) => {
      if (e.detail?.chatHistory && Array.isArray(e.detail.chatHistory)) {
        setMessages(e.detail.chatHistory);
      }
    };
    window.addEventListener('room-session-restored', handleRestore);

    return () => {
      roomSocket.off('chat-history', handleHistory);
      roomSocket.off('chat-message', handleNewMessage);
      window.removeEventListener('room-session-restored', handleRestore);
    };
  }, [roomId]);

  const sendMessage = useCallback((content: string) => {
    if (!content.trim()) return;
    setIsSending(true);
    // Use raw socket emit — message is broadcast back via 'chat-message' event
    roomSocket.getSocket().emit('chat-message', { content }, (res: any) => {
      setIsSending(false);
      if (!res?.success) {
        console.error('Chat send failed', res?.error);
      }
    });
  }, []);

  return { messages, sendMessage, isSending };
};

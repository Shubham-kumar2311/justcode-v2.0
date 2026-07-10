import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { joinRoomByCode } from '../api/rooms.api';
import { toast } from 'react-hot-toast';

export const JoinRoomPage: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (inviteCode: string) => joinRoomByCode(inviteCode),
    onSuccess: (res) => {
      toast.success('Successfully joined room!');
      queryClient.invalidateQueries({ queryKey: ['public-rooms'] });
      navigate(`/rooms/${res.data.data.roomId || res.data.data._id}`);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to join room');
      navigate('/rooms');
    }
  });

  useEffect(() => {
    if (code) {
      mutation.mutate(code);
    } else {
      navigate('/rooms');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 64px)' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1rem' }}>Joining Room...</h2>
      <div className="animate-spin" style={{ width: '32px', height: '32px', border: '3px solid var(--border-color)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%' }}></div>
    </div>
  );
};

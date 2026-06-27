import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { Trophy, Clock, Users, ArrowRight } from 'lucide-react';

export const ContestDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: contest, isLoading } = useQuery({
    queryKey: ['contest', id],
    queryFn: async () => {
      const res = await api.get(`/contests/${id}`);
      return res.data.data;
    }
  });

  const { data: registrations } = useQuery({
    queryKey: ['contest-registrations', id],
    queryFn: async () => {
      const res = await api.get(`/contests/${id}/registrations`);
      return res.data;
    },
    enabled: !!user
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/contests/${id}/register`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contest-registrations', id] });
    }
  });

  if (isLoading || !contest) return <div className="flex-center" style={{ minHeight: '50vh' }}>Loading...</div>;

  const isRegistered = registrations?.data?.some((r: any) => r.userId._id === user?._id);

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', marginBottom: '2rem' }}>
        <Trophy size={48} color="var(--accent-primary)" style={{ marginBottom: '1rem' }} />
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>{contest.title}</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto 2rem auto' }}>
          {contest.description}
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginBottom: '2rem' }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Starts At</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>{new Date(contest.startTime).toLocaleString()}</div>
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Duration</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>{contest.duration} Minutes</div>
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Registered</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={16} /> {registrations?.count || 0}
            </div>
          </div>
        </div>

        {contest.status === 'upcoming' && !isRegistered && (
          <button 
            className="btn btn-primary" 
            style={{ fontSize: '1.2rem', padding: '1rem 2rem' }}
            onClick={() => registerMutation.mutate()}
            disabled={!user || registerMutation.isPending}
          >
            {registerMutation.isPending ? 'Registering...' : 'Register Now'}
          </button>
        )}

        {isRegistered && contest.status === 'upcoming' && (
          <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '8px', display: 'inline-block' }}>
            You are registered! The arena will open when the contest starts.
          </div>
        )}

        {contest.status === 'active' && (
          <Link to={`/contests/${contest._id}/arena`} className="btn btn-primary" style={{ fontSize: '1.2rem', padding: '1rem 2rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
            Enter Arena <ArrowRight size={20} />
          </Link>
        )}

        {contest.status === 'ended' && (
          <Link to={`/contests/${contest._id}/arena`} className="btn btn-secondary" style={{ fontSize: '1.2rem', padding: '1rem 2rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
            View Final Results
          </Link>
        )}
      </div>

      <div className="glass-card" style={{ padding: '2rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Rules & Information</h3>
        <div style={{ color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
          {contest.rules || "Standard contest rules apply. Do not share code during the contest. Submissions are judged using " + contest.scoringType.toUpperCase() + " scoring."}
        </div>
      </div>
    </div>
  );
};

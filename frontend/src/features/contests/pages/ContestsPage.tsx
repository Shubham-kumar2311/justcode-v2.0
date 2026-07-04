import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { Link } from 'react-router-dom';
import { Trophy, Clock, Users, Calendar, Flame, CheckCircle2, Timer, Search } from 'lucide-react';
import { useContestTimer } from '../../../hooks/useContestTimer';
import { useAuth } from '../../../context/AuthContext';
import { useMyContestRegistration } from '../../../hooks/useMyContestRegistration';

type FilterTab = 'all' | 'active' | 'upcoming' | 'ended' | 'mine';

// ─── ContestCard ─────────────────────────────────────────────────────────────

interface ContestCardProps {
  contest: any;
}

const ContestCard: React.FC<ContestCardProps> = ({ contest }) => {
  const { registered } = useMyContestRegistration(contest._id);

  // For upcoming → countdown to start; for active → countdown to end
  const targetDate =
    contest.status === 'upcoming' ? contest.startTime :
    contest.status === 'active'   ? contest.endTime   : null;

  const timer = useContestTimer(targetDate);

  const statusConfig: Record<string, { color: string; bg: string; icon: React.ReactNode; label: string }> = {
    active:   { color: '#10b981', bg: 'rgba(16,185,129,0.12)', icon: <Flame size={13} />, label: 'LIVE' },
    upcoming: { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', icon: <Timer size={13} />, label: 'UPCOMING' },
    ended:    { color: '#6b7280', bg: 'rgba(107,114,128,0.12)', icon: <CheckCircle2 size={13} />, label: 'ENDED' },
  };
  const sc = statusConfig[contest.status] || statusConfig.ended;

  return (
    <div
      className="glass-card"
      style={{
        padding: '1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1.5rem',
        transition: 'transform 0.2s, box-shadow 0.2s',
        borderLeft: `3px solid ${sc.color}`,
      }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Title row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>{contest.title}</h3>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
            padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700,
            color: sc.color, background: sc.bg,
          }}>
            {sc.icon} {sc.label}
          </span>
          {registered && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
              padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700,
              color: '#6366f1', background: 'rgba(99,102,241,0.12)',
            }}>
              ✓ Registered
            </span>
          )}
        </div>

        <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.9rem', lineHeight: 1.5 }}>
          {contest.description?.length > 120 ? contest.description.slice(0, 120) + '…' : contest.description}
        </p>

        {/* Meta row */}
        <div style={{ display: 'flex', gap: '1.25rem', color: 'var(--text-muted)', fontSize: '0.85rem', flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Calendar size={14} />
            {new Date(contest.startTime).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Clock size={14} />
            {contest.duration} min
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Users size={14} />
            {contest.registrationCount ?? 0} participants
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Trophy size={14} />
            {(contest.scoringType ?? 'icpc').toUpperCase()} · {contest.problemCount ?? contest.problemIds?.length ?? 0} problems
          </span>
        </div>

        {/* Live countdown */}
        {!timer.expired && targetDate && (
          <div style={{
            marginTop: '0.75rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.35rem 0.75rem',
            background: 'rgba(255,255,255,0.04)',
            borderRadius: '8px',
            fontSize: '0.88rem',
            fontFamily: 'var(--font-mono)',
            color: contest.status === 'active' && timer.totalSeconds < 600 ? '#ef4444' : sc.color,
            fontWeight: 600,
          }}>
            <Clock size={14} />
            {contest.status === 'upcoming' ? 'Starts in ' : 'Ends in '}
            {timer.formatted}
          </div>
        )}
      </div>

      {/* CTA Button */}
      <div style={{ flexShrink: 0 }}>
        <Link
          to={`/contests/${contest._id}`}
          className="btn btn-primary"
          style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}
        >
          {contest.status === 'active' ? 'Enter Arena' : contest.status === 'upcoming' ? 'View Details' : 'View Results'}
        </Link>
      </div>
    </div>
  );
};

// ─── ContestsPage ─────────────────────────────────────────────────────────────

export const ContestsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');

  const { data: contests, isLoading } = useQuery({
    queryKey: ['contests'],
    queryFn: async () => {
      const res = await api.get('/contests');
      return res.data.data as any[];
    },
    refetchInterval: 60_000, // Auto-refresh every 60s
  });

  // Filter by tab
  const filtered = (contests ?? []).filter((c) => {
    const matchTab =
      activeTab === 'all'      ? true :
      activeTab === 'active'   ? c.status === 'active' :
      activeTab === 'upcoming' ? c.status === 'upcoming' :
      activeTab === 'ended'    ? c.status === 'ended' :
      false; // 'mine' is handled separately via registration hook (see below)

    const matchSearch = search === '' ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase());

    return matchTab && matchSearch;
  });

  const tabs: { key: FilterTab; label: string; icon: React.ReactNode }[] = [
    { key: 'all',      label: 'All',      icon: <Trophy size={15} /> },
    { key: 'active',   label: 'Live',     icon: <Flame size={15} /> },
    { key: 'upcoming', label: 'Upcoming', icon: <Timer size={15} /> },
    { key: 'ended',    label: 'Ended',    icon: <CheckCircle2 size={15} /> },
  ];

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
      {/* Page header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <Trophy color="var(--accent-primary)" size={32} /> Contests
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Compete, solve, and climb the leaderboard in time-limited programming contests.
        </p>
      </div>

      {/* Filters + search */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Tab bar */}
        <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-secondary)', padding: '0.35rem', borderRadius: '10px' }}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.45rem 1rem', borderRadius: '7px', border: 'none', cursor: 'pointer',
                fontSize: '0.88rem', fontWeight: 600, transition: 'all 0.15s',
                background: activeTab === tab.key ? 'var(--accent-primary)' : 'transparent',
                color: activeTab === tab.key ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '200px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.45rem 0.75rem' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search contests..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: '0.9rem', flex: 1 }}
          />
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex-center" style={{ minHeight: '30vh', color: 'var(--text-muted)' }}>
          <div className="animate-pulse">Loading contests...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '5rem 0', color: 'var(--text-secondary)' }}>
          <Trophy size={52} style={{ opacity: 0.15, marginBottom: '1rem' }} />
          <p style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>No contests found</p>
          <p style={{ color: 'var(--text-muted)' }}>
            {activeTab === 'all' ? 'No contests available right now. Check back later!' : `No ${activeTab} contests at the moment.`}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filtered.map((contest: any) => (
            <ContestCard key={contest._id} contest={contest} />
          ))}
        </div>
      )}
    </div>
  );
};

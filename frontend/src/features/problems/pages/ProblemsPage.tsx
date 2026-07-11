import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { Search, Bookmark, BookmarkCheck, ChevronUp, ChevronDown, Check, ArrowUpDown, Filter, Shuffle, Star, Lock, BarChart2, Trophy } from 'lucide-react';
import { DailyChallengeBanner } from '../components/DailyChallengeBanner';

interface Problem {
  _id: string;
  id?: number;
  frontendId?: number;
  frontend_id?: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topics?: string[];
  acceptance_rate?: number;
  status?: string;
  isPremium?: boolean;
}

type SortField = 'frontendId' | 'difficulty' | 'acceptance_rate';
type SortOrder = 'asc' | 'desc';

const DIFFICULTY_OPTIONS = ['Easy', 'Medium', 'Hard'];
const TOPIC_OPTIONS = [
  'Array', 'String', 'Hash Table', 'Dynamic Programming', 'Math',
  'Sorting', 'Greedy', 'Depth-First Search', 'Binary Search', 'Tree',
  'Graph', 'Two Pointers', 'Linked List', 'Stack', 'Queue',
];


const getDifficultyColor = (diff: string) => {
  switch (diff) {
    case 'Easy': return 'var(--success)';
    case 'Medium': return 'var(--warning)';
    case 'Hard': return 'var(--error)';
    default: return 'var(--text-secondary)';
  }
};

const fetchProblems = async (params: Record<string, string>) => {
  const response = await api.get('/problems', { params });
  return response.data;
};

const fetchUserBookmarks = async (): Promise<string[]> => {
  try {
    const res = await api.get('/bookmarks', { params: { limit: 200 } });
    return (res.data.data || []).map((b: any) =>
      typeof b.problemId === 'string' ? b.problemId : b.problemId?._id
    );
  } catch {
    return [];
  }
};

export const ProblemsPage: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [difficulty, setDifficulty] = useState('');
  const [topic, setTopic] = useState('');
  const [sortField, setSortField] = useState<SortField>('frontendId');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const buildParams = (): Record<string, string> => {
    const params: Record<string, string> = {
      page: page.toString(),
      limit: '20',
      sort: `${sortOrder === 'desc' ? '-' : ''}${sortField}`,
    };
    if (search) params.search = search;
    if (difficulty) params.difficulty = difficulty;
    if (topic) params.topics = topic;
    return params;
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['problems', page, search, difficulty, topic, sortField, sortOrder],
    queryFn: () => fetchProblems(buildParams()),
  });

  // Bookmarks for current user
  const { data: bookmarkedIds = [] } = useQuery({
    queryKey: ['bookmarks-list'],
    queryFn: fetchUserBookmarks,
    enabled: !!user,
  });

  const bookmarkMutation = useMutation({
    mutationFn: (problemId: string) => api.post(`/bookmarks/${problemId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks-list'] });
    },
  });

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const { data: statsData } = useQuery({
    queryKey: ['user-stats', user?._id],
    queryFn: () => api.get(`/users/${user?._id}/stats`).then(r => r.data),
    enabled: !!user?._id,
  });

  console.log('DEBUG STATS - User ID:', user?._id);
  console.log('DEBUG STATS - statsData:', statsData);

  const solvedIds: string[] = (statsData?.stats?.solvedProblems || []).map((id: any) => id.toString());
  const totalSolved = statsData?.stats?.totalSolved || 0;
  const totalCount = data?.total || (statsData?.totalProblems ? (statsData.totalProblems.easy + statsData.totalProblems.medium + statsData.totalProblems.hard) : 3977);

  const handleRandomProblem = () => {
    if (data?.data && data.data.length > 0) {
      const randomIndex = Math.floor(Math.random() * data.data.length);
      navigate(`/problems/${data.data[randomIndex]._id}`);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 1.5rem', minHeight: 'calc(100vh - 64px - 80px)', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Top Dashboard Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <DailyChallengeBanner />
        
        {/* User Progress Widget */}
        <div style={{ 
          padding: '1.5rem', 
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'center',
          background: '#ffffff', 
          borderRadius: '12px',
          border: '1px solid #eaeaea',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#f4f4f5', border: '1px solid #e4e4e7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Trophy size={20} color="#52525b" />
              </div>
              <div>
                <h3 style={{ fontSize: '0.7rem', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.15rem 0', fontWeight: 600 }}>Your Progress</h3>
                <div style={{ fontSize: '1.15rem', fontWeight: 600, color: '#09090b' }}>{totalSolved} <span style={{ fontSize: '0.85rem', color: '#a1a1aa', fontWeight: 400 }}>/ {totalCount}</span></div>
              </div>
            </div>
            
            <button
              onClick={handleRandomProblem}
              className="btn"
              style={{
                borderRadius: '8px',
                width: '32px',
                height: '32px',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#fafafa',
                border: '1px solid #eaeaea',
                color: '#52525b',
                transition: 'all 0.2s',
                cursor: 'pointer'
              }}
              title="Pick One (Random)"
              onMouseEnter={(e) => { e.currentTarget.style.background = '#f4f4f5'; e.currentTarget.style.borderColor = '#e4e4e7'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = '#fafafa'; e.currentTarget.style.borderColor = '#eaeaea'; }}
            >
              <Shuffle size={14} />
            </button>
          </div>
          
          {/* Progress Bar */}
          <div style={{ width: '100%', height: '6px', background: '#f4f4f5', borderRadius: '999px', overflow: 'hidden' }}>
            <div style={{ 
              width: `${totalCount > 0 ? (totalSolved / totalCount) * 100 : 0}%`, 
              height: '100%', 
              background: '#10b981',
              borderRadius: '999px',
              transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)'
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
             <span style={{ fontSize: '0.7rem', fontWeight: 500, color: '#71717a' }}>
               {totalCount > 0 ? ((totalSolved / totalCount) * 100).toFixed(1) : 0}% Completed
             </span>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex-between" style={{ marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flex: '1 1 300px' }}>
          {/* Search Input Pill */}
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={16} style={{ position: 'absolute', left: '1.25rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
            <input
              id="search-problems"
              type="text"
              placeholder="Search questions..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              style={{
                paddingLeft: '2.75rem',
                paddingRight: '1.25rem',
                paddingTop: '0.65rem',
                paddingBottom: '0.65rem',
                width: '100%',
                borderRadius: '9999px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                fontSize: '0.95rem',
                color: '#1e293b',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                transition: 'all 0.2s'
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)'; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.02)'; }}
            />
          </div>

          {/* Sort Toggle Button */}
          <button
            onClick={() => handleSortClick('frontendId')}
            className="btn btn-secondary"
            style={{
              borderRadius: '50%',
              width: '42px',
              height: '42px',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              color: '#475569',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            }}
            title="Sort by Number"
          >
            <ArrowUpDown size={18} />
          </button>

          {/* Filter Toggle Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="btn btn-secondary"
            style={{
              borderRadius: '50%',
              width: '42px',
              height: '42px',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: showFilters || difficulty || topic ? '#e0e7ff' : '#ffffff',
              border: `1px solid ${showFilters || difficulty || topic ? '#c7d2fe' : '#e2e8f0'}`,
              color: showFilters || difficulty || topic ? '#4f46e5' : '#475569',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            }}
            title="Filter Questions"
          >
            <Filter size={18} />
          </button>
        </div>
      </div>

      {/* Optional Filter Panel */}
      {(showFilters || difficulty || topic) && (
        <div className="glass-card animate-fade-in" style={{ padding: '1rem', marginBottom: '1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Filters:</span>
          <select
            value={difficulty}
            onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}
            style={{ padding: '0.4rem 0.75rem', background: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.85rem', color: 'var(--text-primary)' }}
          >
            <option value="">All Difficulty</option>
            {DIFFICULTY_OPTIONS.map((d) => (<option key={d} value={d}>{d}</option>))}
          </select>

          <select
            value={topic}
            onChange={(e) => { setTopic(e.target.value); setPage(1); }}
            style={{ padding: '0.4rem 0.75rem', background: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.85rem', color: 'var(--text-primary)' }}
          >
            <option value="">All Topics</option>
            {TOPIC_OPTIONS.map((t) => (<option key={t} value={t}>{t}</option>))}
          </select>

          {(difficulty || topic) && (
            <button onClick={() => { setDifficulty(''); setTopic(''); setPage(1); }} className="btn" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', color: 'var(--error)', background: 'transparent' }}>
              Clear Filters
            </button>
          )}
        </div>
      )}

      {/* Modern Problem List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {isLoading ? (
          <div className="flex-center" style={{ padding: '4rem' }}>Loading questions...</div>
        ) : isError ? (
          <div className="flex-center" style={{ padding: '4rem', color: 'var(--error)' }}>Failed to load questions.</div>
        ) : data?.data?.length === 0 ? (
          <div className="flex-center" style={{ padding: '4rem', color: 'var(--text-secondary)' }}>No questions found matching your criteria.</div>
        ) : (
          data?.data.map((problem: Problem, idx: number) => {
            const isBookmarked = bookmarkedIds.includes(problem._id);
            const isSolved = solvedIds.includes(problem._id);
            const num = problem.frontendId ?? problem.id ?? problem.frontend_id;

            return (
              <div
                key={problem._id}
                onClick={() => navigate(`/problems/${problem._id}`)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem 1.5rem',
                  borderRadius: '12px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '8px',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)'
                }}
                onMouseEnter={(e) => { 
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                  e.currentTarget.style.borderColor = '#d1d5db';
                }}
                onMouseLeave={(e) => { 
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                }}
              >
                {/* Left: Status & Title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, minWidth: 0 }}>
                  <div style={{ width: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {isSolved ? (
                      <Check size={18} color="var(--success)" strokeWidth={3} />
                    ) : (
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--border-color)', opacity: 0.5 }} />
                    )}
                  </div>
                  <div style={{
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    fontSize: '0.95rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {num ? `${num}. ` : ''}{problem.title}
                  </div>
                </div>

                {/* Right: Acceptance, Difficulty, Icons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexShrink: 0 }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontFamily: 'var(--font-mono)', minWidth: '55px', textAlign: 'right' }}>
                    {problem.acceptance_rate != null ? `${problem.acceptance_rate.toFixed(1)}%` : '—'}
                  </span>

                  <span style={{
                    color: getDifficultyColor(problem.difficulty),
                    fontWeight: 500,
                    fontSize: '0.9rem',
                    minWidth: '45px',
                    textAlign: 'left'
                  }}>
                    {problem.difficulty === 'Medium' ? 'Med.' : problem.difficulty}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
                    <span title="Solutions / Tests available" style={{ display: 'flex', alignItems: 'center', gap: '2px', opacity: 0.5, fontSize: '0.75rem' }}>
                      <BarChart2 size={15} />
                      {problem.isPremium && <Lock size={13} />}
                    </span>

                    {user && (
                      <button
                        onClick={(e) => { e.stopPropagation(); bookmarkMutation.mutate(problem._id); }}
                        title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          color: isBookmarked ? 'var(--warning)' : 'var(--text-muted)',
                          padding: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          transition: 'transform 0.15s, color 0.15s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.15)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                      >
                        <Star size={18} fill={isBookmarked ? 'var(--warning)' : 'none'} color={isBookmarked ? 'var(--warning)' : 'var(--text-muted)'} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex-center" style={{ marginTop: '2rem', gap: '1rem' }}>
          <button
            className="btn btn-secondary"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span style={{ color: 'var(--text-secondary)' }}>
            Page {page} of {data.totalPages}
          </span>
          <button
            className="btn btn-secondary"
            disabled={page === data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ProblemsPage;

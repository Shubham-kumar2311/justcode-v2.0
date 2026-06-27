import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { Search, Filter, Bookmark, BookmarkCheck, ChevronUp, ChevronDown } from 'lucide-react';

interface Problem {
  _id: string;
  frontend_id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topics?: string[];
  acceptance_rate?: number;
  status?: string;
}

type SortField = 'frontend_id' | 'difficulty' | 'acceptance_rate';
type SortOrder = 'asc' | 'desc';

const DIFFICULTY_OPTIONS = ['Easy', 'Medium', 'Hard'];
const TOPIC_OPTIONS = [
  'Array', 'String', 'Hash Table', 'Dynamic Programming', 'Math',
  'Sorting', 'Greedy', 'Depth-First Search', 'Binary Search', 'Tree',
  'Graph', 'Two Pointers', 'Linked List', 'Stack', 'Queue',
];
const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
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

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [topic, setTopic] = useState('');
  const [sortField, setSortField] = useState<SortField>('frontend_id');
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

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? <ChevronUp size={14} style={{ verticalAlign: 'middle' }} /> : <ChevronDown size={14} style={{ verticalAlign: 'middle' }} />;
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '2rem 1.5rem', minHeight: 'calc(100vh - 64px - 80px)' }}>
      
      {/* Header */}
      <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h1 style={{ fontSize: '2rem' }}>Problems</h1>
      </div>

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 220px', minWidth: '180px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input
            id="search-problems"
            type="text"
            placeholder="Search problems..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ paddingLeft: '2.25rem', width: '100%' }}
          />
        </div>

        {/* Difficulty filter */}
        <select
          id="filter-difficulty"
          value={difficulty}
          onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}
          style={{ padding: '0.5rem 0.75rem', background: 'var(--bg-secondary)', minWidth: '140px' }}
        >
          <option value="">All Difficulty</option>
          {DIFFICULTY_OPTIONS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        {/* Topic filter */}
        <select
          id="filter-topic"
          value={topic}
          onChange={(e) => { setTopic(e.target.value); setPage(1); }}
          style={{ padding: '0.5rem 0.75rem', background: 'var(--bg-secondary)', minWidth: '160px' }}
        >
          <option value="">All Topics</option>
          {TOPIC_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {/* Problem table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {isLoading ? (
          <div className="flex-center" style={{ padding: '4rem' }}>Loading problems...</div>
        ) : isError ? (
          <div className="flex-center" style={{ padding: '4rem', color: 'var(--error)' }}>Failed to load problems.</div>
        ) : data?.data?.length === 0 ? (
          <div className="flex-center" style={{ padding: '4rem', color: 'var(--text-secondary)' }}>No problems found matching your criteria.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                {user && <th style={{ padding: '0.75rem 1rem', width: '40px' }}></th>}
                <th
                  style={{ padding: '0.75rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSortClick('frontend_id')}
                >
                  # <SortIcon field="frontend_id" />
                </th>
                <th style={{ padding: '0.75rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Title</th>
                <th style={{ padding: '0.75rem 1rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Topics</th>
                <th
                  style={{ padding: '0.75rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSortClick('difficulty')}
                >
                  Difficulty <SortIcon field="difficulty" />
                </th>
                <th
                  style={{ padding: '0.75rem 1.5rem', fontWeight: 500, color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none' }}
                  onClick={() => handleSortClick('acceptance_rate')}
                >
                  Acceptance <SortIcon field="acceptance_rate" />
                </th>
              </tr>
            </thead>
            <tbody>
              {data?.data.map((problem: Problem) => {
                const isBookmarked = bookmarkedIds.includes(problem._id);
                return (
                  <tr key={problem._id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color 0.2s' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.03)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    {user && (
                      <td style={{ padding: '0.75rem 0.5rem 0.75rem 1rem', width: '40px' }}>
                        <button
                          onClick={() => bookmarkMutation.mutate(problem._id)}
                          title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: isBookmarked ? 'var(--accent-primary)' : 'var(--text-muted)',
                            padding: '2px',
                            display: 'flex',
                            alignItems: 'center',
                            borderRadius: '4px',
                            transition: 'color 0.2s',
                          }}
                        >
                          {isBookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                        </button>
                      </td>
                    )}
                    <td style={{ padding: '0.75rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      {problem.frontend_id}
                    </td>
                    <td style={{ padding: '0.75rem 1.5rem' }}>
                      <Link to={`/problems/${problem._id}`} style={{ fontWeight: 500 }}>
                        {problem.title}
                      </Link>
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        {problem.topics?.slice(0, 2).map((t) => (
                          <span key={t} style={{
                            fontSize: '0.7rem',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: 'rgba(99, 102, 241, 0.15)',
                            color: 'var(--accent-primary)',
                            cursor: 'pointer',
                          }} onClick={() => { setTopic(t); setPage(1); }}>
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem 1.5rem' }}>
                      <span style={{ color: getDifficultyColor(problem.difficulty), fontWeight: 500 }}>
                        {problem.difficulty}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 1.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                      {problem.acceptance_rate != null ? `${problem.acceptance_rate.toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { ProblemDescription } from '../components/ProblemDescription';
import { CodeEditor } from '../components/CodeEditor';
import { Terminal } from '../components/Terminal';
import { Stopwatch } from '../components/Stopwatch';
import { Play, Send, Bookmark, BookmarkCheck, RotateCcw, FileText, MessageSquare, History } from 'lucide-react';
import { DiscussionsTab } from '../components/DiscussionsTab';
import { SubmissionsTab } from '../components/SubmissionsTab';
import { useSubmissionSocket, type SubmissionStatus } from '../../../hooks/useSubmissionSocket';
import { ErrorBoundary } from '../../../components/ErrorBoundary';

function getTemplateForLanguage(problem: any, lang: string): string {
  if (!problem) return '// Write your code here\n';
  const snippets = problem.codeSnippets || problem.code_snippets || {};
  if (snippets[lang]) return snippets[lang];
  if (lang === 'python' && snippets['python3']) return snippets['python3'];
  if (lang === 'javascript' && snippets['js']) return snippets['js'];
  if (lang === 'cpp' && snippets['c++']) return snippets['c++'];
  if (lang === 'csharp' && snippets['cs']) return snippets['cs'];
  if (lang === 'golang' && snippets['go']) return snippets['go'];
  return '// Write your code here\n';
}

const TERMINAL_VERDICTS: SubmissionStatus[] = [
  'ACCEPTED', 'WRONG_ANSWER', 'TIME_LIMIT_EXCEEDED', 'MEMORY_LIMIT_EXCEEDED',
  'RUNTIME_ERROR', 'COMPILATION_ERROR', 'INTERNAL_ERROR',
];

const AUTO_SAVE_INTERVAL_MS = 30_000; // 30 seconds

function isTerminalStatus(status: SubmissionStatus): boolean {
  return TERMINAL_VERDICTS.includes(status);
}

export const ProblemDetailPage: React.FC = () => {
  const { id, contestId: paramContestId } = useParams<{ id: string; contestId?: string }>();
  const location = useLocation();
  const queryContestId = new URLSearchParams(location.search).get('contestId');
  const contestId = paramContestId || queryContestId;
  const isContestMode = Boolean(contestId);

  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'description' | 'submissions' | 'discussions'>('description');

  useEffect(() => {
    if (isContestMode && activeTab === 'discussions') {
      setActiveTab('description');
    }
  }, [isContestMode, activeTab]);

  const [code, setCode] = useState('');
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem('justcode_preferred_language') || 'javascript';
    } catch {
      return 'javascript';
    }
  });
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [initialLoaded, setInitialLoaded] = useState(false);

  const autoSaveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSavedCodeRef = useRef<string>('');

  useEffect(() => {
    setInitialLoaded(false);
  }, [id]);

  const { update: submissionUpdate, reset: resetSubmission } = useSubmissionSocket(activeSubmissionId);

  // ─── Problem query ────────────────────────────────────────────────────────
  const { data, isLoading, isError } = useQuery({
    queryKey: ['problem', id, contestId],
    queryFn: async () => {
      const url = contestId ? `/problems/${id}?contestId=${contestId}` : `/problems/${id}`;
      const response = await api.get(url);
      return response.data;
    },
  });

  // ─── Bookmark query ───────────────────────────────────────────────────────
  const { data: bookmarkData } = useQuery({
    queryKey: ['bookmark', id],
    queryFn: async () => {
      if (!user || !id) return { bookmarked: false };
      const res = await api.get(`/bookmarks/${id}`);
      return res.data;
    },
    enabled: !!user && !!id,
  });

  // ─── User Stats query ─────────────────────────────────────────────────────
  const { data: statsData } = useQuery({
    queryKey: ['user-stats', user?._id],
    queryFn: () => api.get(`/users/${user?._id}/stats`).then(r => r.data),
    enabled: !!user?._id,
  });
  const isSolved = statsData?.stats?.solvedProblems?.includes(id) || false;

  const bookmarkMutation = useMutation({
    mutationFn: async () => api.post(`/bookmarks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmark', id] });
    },
  });

  // ─── Saved code restore on load ───────────────────────────────────────────
  const { data: savedCodeData } = useQuery({
    queryKey: ['saved-code', id, language],
    queryFn: async () => {
      if (!user || !id) return null;
      const res = await api.get(`/saved-code/${id}`, { params: { language } });
      return res.data.savedCode;
    },
    enabled: !!user && !!id,
  });

  // ─── Default code setup when problem loads ────────────────────────────────
  useEffect(() => {
    if (!data?.problem || initialLoaded) return;

    const preferredLang = (() => {
      try {
        return localStorage.getItem('justcode_preferred_language') || (user as any)?.settings?.defaultLanguage || language || 'javascript';
      } catch {
        return (user as any)?.settings?.defaultLanguage || language || 'javascript';
      }
    })();

    if (data.userStatus?.code) {
      setCode(data.userStatus.code);
      const initialLang = data.userStatus.language || preferredLang;
      setLanguage(initialLang);
      lastSavedCodeRef.current = data.userStatus.code;
      setInitialLoaded(true);
      return;
    }

    const isSavedCodeResolved = !user || savedCodeData !== undefined;
    if (isSavedCodeResolved) {
      if (preferredLang !== language) {
        setLanguage(preferredLang);
      }
      if (savedCodeData?.code) {
        setCode(savedCodeData.code);
        lastSavedCodeRef.current = savedCodeData.code;
      } else {
        const tmpl = getTemplateForLanguage(data.problem, preferredLang);
        setCode(tmpl);
        lastSavedCodeRef.current = tmpl;
      }
      setInitialLoaded(true);
    }
  }, [data, savedCodeData, initialLoaded, user, language]);

  // ─── Auto-save code every 30 seconds ──────────────────────────────────────
  const saveCode = useCallback(async () => {
    if (!user || !id || !code || code === lastSavedCodeRef.current) return;
    try {
      setAutoSaveStatus('saving');
      await api.post('/saved-code', { problemId: id, language, code });
      lastSavedCodeRef.current = code;
      setAutoSaveStatus('saved');
      setTimeout(() => setAutoSaveStatus('idle'), 2000);
    } catch {
      setAutoSaveStatus('idle'); // Silent fail — auto-save is best-effort
    }
  }, [user, id, language, code]);

  useEffect(() => {
    if (!user) return;
    if (autoSaveTimerRef.current) clearInterval(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setInterval(saveCode, AUTO_SAVE_INTERVAL_MS);
    return () => {
      if (autoSaveTimerRef.current) clearInterval(autoSaveTimerRef.current);
    };
  }, [saveCode, user]);

  const handleLanguageChange = async (newLang: string) => {
    if (user && id && code && code !== getTemplateForLanguage(data?.problem, language)) {
      try {
        api.post('/saved-code', { problemId: id, language, code });
      } catch { }
    }
    try {
      localStorage.setItem('justcode_preferred_language', newLang);
    } catch { }
    setLanguage(newLang);
    if (!data?.problem) return;

    if (!user) {
      const tmpl = getTemplateForLanguage(data.problem, newLang);
      setCode(tmpl);
      lastSavedCodeRef.current = tmpl;
      return;
    }

    try {
      const res = await api.get(`/saved-code/${id}`, { params: { language: newLang } });
      if (res.data?.savedCode?.code) {
        setCode(res.data.savedCode.code);
        lastSavedCodeRef.current = res.data.savedCode.code;
      } else {
        const tmpl = getTemplateForLanguage(data.problem, newLang);
        setCode(tmpl);
        lastSavedCodeRef.current = tmpl;
      }
    } catch {
      const tmpl = getTemplateForLanguage(data.problem, newLang);
      setCode(tmpl);
      lastSavedCodeRef.current = tmpl;
    }
  };

  const [terminalHeight, setTerminalHeight] = useState(260);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const windowHeight = window.innerHeight - 64; // subtract navbar
      const newHeight = window.innerHeight - e.clientY;
      if (newHeight >= 40 && newHeight <= windowHeight - 120) {
        setTerminalHeight(newHeight);
      }
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // ─── Real-time submission updates ─────────────────────────────────────────
  useEffect(() => {
    if (!submissionUpdate) return;
    const { status } = submissionUpdate;
    if (isTerminalStatus(status)) {
      if (activeSubmissionId) {
        api.get(`/submissions/${activeSubmissionId}/result`)
          .then((res) => {
            setExecutionResult(res.data.submission);
            setIsExecuting(false);
            setActiveSubmissionId(null);
            // Invalidate both the regular and contest submission list queries
            queryClient.invalidateQueries({ queryKey: ['problem-submissions', id] });
            queryClient.invalidateQueries({ queryKey: ['problem-submissions', id, contestId] });
          })
          .catch(() => {
            setExecutionResult({ ...submissionUpdate });
            setIsExecuting(false);
            setActiveSubmissionId(null);
            queryClient.invalidateQueries({ queryKey: ['problem-submissions', id] });
            queryClient.invalidateQueries({ queryKey: ['problem-submissions', id, contestId] });
          });
      }
    } else {
      setExecutionResult({ status, isIntermediate: true });
    }
  }, [submissionUpdate, activeSubmissionId, id, contestId, queryClient]);

  // ─── Polling fallback for active submission ─────────────────────────────────
  useEffect(() => {
    if (!activeSubmissionId) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await api.get(`/submissions/${activeSubmissionId}/result`);
        const sub = res.data?.submission;
        if (sub && (isTerminalStatus(sub.status) || isTerminalStatus(sub.verdict))) {
          clearInterval(pollInterval);
          setExecutionResult(sub);
          setIsExecuting(false);
          setActiveSubmissionId(null);
          queryClient.invalidateQueries({ queryKey: ['problem-submissions', id] });
          queryClient.invalidateQueries({ queryKey: ['problem-submissions', id, contestId] });
        } else if (sub && sub.status) {
          setExecutionResult({ status: sub.status, isIntermediate: true });
        }
      } catch (err) {
        // Silent catch during polling
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [activeSubmissionId, id, contestId, queryClient]);

  // ─── Run / Submit handlers ─────────────────────────────────────────────────
  const handleRunCode = async (submit: boolean = false) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setIsExecuting(true);
    setExecutionResult(null);
    resetSubmission();
    setActiveSubmissionId(null);

    try {
      if (submit) {
        const endpoint = isContestMode ? `/contests/${contestId}/submit` : '/submissions/submit';
        const response = await api.post(endpoint, {
          code, language, problemId: data.problem._id,
        });
        const { submissionId } = response.data;
        setActiveSubmissionId(submissionId);
        setExecutionResult({ status: 'PENDING', isIntermediate: true });
      } else {
        const response = await api.post('/execution/run', {
          code, language, problemId: data.problem._id,
        });
        setExecutionResult(response.data);
        setIsExecuting(false);
      }
    } catch (err: any) {
      setExecutionResult({
        status: 'Error',
        testCaseResults: [{
          index: 0,
          input: 'N/A',
          expectedOutput: 'N/A',
          actualOutput: null,
          passed: false,
          error: err.response?.data?.message || 'Execution failed due to server error',
          runtimeMs: 0,
          memoryKB: 0,
        }],
      });
      setIsExecuting(false);
    }
  };

  if (isLoading) return <div className="flex-center" style={{ minHeight: 'calc(100vh - 64px)' }}>Loading problem...</div>;
  if (isError || !data?.problem) return <div className="flex-center" style={{ minHeight: 'calc(100vh - 64px)', color: 'var(--error)' }}>Problem not found.</div>;

  const isBookmarked = bookmarkData?.bookmarked ?? false;
  const problem = data.problem;

  return (
    <ErrorBoundary>
      <div style={{ display: 'flex', height: 'calc(100vh - 64px)', overflow: 'hidden' }}>

        {/* Left Panel: Description */}
        <div style={{ width: '40%', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
          {isContestMode && (
            <div style={{ padding: '0.6rem 1rem', background: 'rgba(99, 102, 241, 0.12)', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                🏆 Contest Mode
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => navigate(`/contests/${contestId}?tab=leaderboard`)}
                  className="btn btn-secondary"
                  style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  🏆 Standings
                </button>
                <button
                  onClick={() => navigate(`/contests/${contestId}`)}
                  className="btn btn-secondary"
                  style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem', height: 'auto' }}
                >
                  Back to Contest
                </button>
              </div>
            </div>
          )}
          <div className="tab-bar">
            <button className={`tab-btn ${activeTab === 'description' ? 'active' : ''}`} onClick={() => setActiveTab('description')}>
              <FileText size={16} /> Description
            </button>
            {!isContestMode && (
              <button className={`tab-btn ${activeTab === 'discussions' ? 'active' : ''}`} onClick={() => setActiveTab('discussions')}>
                <MessageSquare size={16} /> Discussions
              </button>
            )}
            <button className={`tab-btn ${activeTab === 'submissions' ? 'active' : ''}`} onClick={() => setActiveTab('submissions')}>
              <History size={16} /> Submissions
            </button>
          </div>
          <div className="pane-content" style={{ overflowY: 'auto', flex: 1 }}>
            {activeTab === 'description' && problem && <ProblemDescription problem={problem} isSolved={isSolved} isContestMode={isContestMode} />}
            {!isContestMode && activeTab === 'discussions' && problem && <DiscussionsTab problemId={problem._id} />}
            {activeTab === 'submissions' && problem && <SubmissionsTab problemId={problem._id} contestId={contestId || undefined} />}
          </div>
        </div>

        {/* Right Panel: Editor & Terminal */}
        <div style={{ width: '60%', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>

          {/* Toolbar */}
          <div className="flex-between" style={{ padding: '0.5rem 1rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
            <div className="flex-center" style={{ gap: '1rem' }}>
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                style={{ padding: '0.5rem', background: 'var(--bg-secondary)', width: 'auto', borderRadius: '6px', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
              >
                <option value="javascript">JavaScript</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="c">C</option>
                <option value="csharp">C#</option>
                <option value="golang">Go</option>
                <option value="rust">Rust</option>
              </select>

              <button
                onClick={() => {
                  if (window.confirm('Reset code to default template? Your current edits will be lost.')) {
                    const tmpl = getTemplateForLanguage(data?.problem, language);
                    setCode(tmpl);
                    lastSavedCodeRef.current = tmpl;
                  }
                }}
                className="btn btn-secondary"
                style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                title="Reset code to default problem template"
              >
                <RotateCcw size={14} /> Reset
              </button>

              <Stopwatch />

              {/* Auto-save indicator */}
              {user && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: '60px' }}>
                  {autoSaveStatus === 'saving' && '💾 Saving...'}
                  {autoSaveStatus === 'saved' && '✓ Saved'}
                </span>
              )}
            </div>

            <div className="flex-center" style={{ gap: '0.5rem' }}>
              {/* Bookmark toggle */}
              {user && (
                <button
                  id="bookmark-btn"
                  onClick={() => bookmarkMutation.mutate()}
                  disabled={bookmarkMutation.isPending}
                  title={isBookmarked ? 'Remove bookmark' : 'Bookmark this problem'}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: isBookmarked ? 'var(--accent-primary)' : 'var(--text-muted)',
                    padding: '0.4rem',
                    display: 'flex',
                    alignItems: 'center',
                    borderRadius: '6px',
                    transition: 'color 0.2s',
                  }}
                >
                  {isBookmarked ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
                </button>
              )}

              <button
                onClick={() => handleRunCode(false)}
                disabled={isExecuting}
                className="btn btn-secondary"
              >
                <Play size={16} /> Run Code
              </button>
              <button
                onClick={() => handleRunCode(true)}
                disabled={isExecuting}
                className="btn btn-primary"
              >
                <Send size={16} /> Submit
              </button>
            </div>
          </div>

          {/* Editor Area */}
          <div style={{ flex: 1, overflow: 'hidden', minHeight: '120px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <CodeEditor code={code} language={language} onChange={setCode} />
          </div>

          {/* Horizontal Splitter / Resizer */}
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              isDraggingRef.current = true;
              document.body.style.cursor = 'row-resize';
              document.body.style.userSelect = 'none';
            }}
            onDoubleClick={() => setTerminalHeight(terminalHeight <= 50 ? 260 : 40)}
            title="Drag up/down to resize terminal, or double-click to collapse/expand"
            style={{
              height: '8px',
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-color)',
              borderBottom: '1px solid var(--border-color)',
              cursor: 'row-resize',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 0.15s',
              zIndex: 10,
              userSelect: 'none',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#e5e7eb'; }}
            onMouseLeave={(e) => { if (!isDraggingRef.current) e.currentTarget.style.background = 'var(--bg-surface)'; }}
          >
            {/* Grab grip indicator */}
            <div style={{ width: '36px', height: '3px', background: '#9ca3af', borderRadius: '2px' }} />
          </div>

          {/* Terminal Area */}
          <div style={{ height: `${terminalHeight}px`, minHeight: '40px', maxHeight: '80%', overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: isDraggingRef.current ? 'none' : 'height 0.2s ease' }}>
            <Terminal
              executionResult={executionResult}
              isExecuting={isExecuting}
              code={code}
              language={language}
              problemDescription={data.problem.description}
              inputFormat={data.problem.input_form}
              isContestMode={isContestMode}
            />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default ProblemDetailPage;

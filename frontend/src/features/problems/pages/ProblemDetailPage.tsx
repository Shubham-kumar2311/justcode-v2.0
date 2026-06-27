import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { ProblemDescription } from '../components/ProblemDescription';
import { CodeEditor } from '../components/CodeEditor';
import { Terminal } from '../components/Terminal';
import { Stopwatch } from '../components/Stopwatch';
import { Play, Send, Bookmark, BookmarkCheck } from 'lucide-react';
import { DiscussionsTab } from '../components/DiscussionsTab';
import { useSubmissionSocket, type SubmissionStatus } from '../../../hooks/useSubmissionSocket';

const TERMINAL_VERDICTS: SubmissionStatus[] = [
  'ACCEPTED', 'WRONG_ANSWER', 'TIME_LIMIT_EXCEEDED', 'MEMORY_LIMIT_EXCEEDED',
  'RUNTIME_ERROR', 'COMPILATION_ERROR', 'INTERNAL_ERROR',
];

const AUTO_SAVE_INTERVAL_MS = 30_000; // 30 seconds

function isTerminalStatus(status: SubmissionStatus): boolean {
  return TERMINAL_VERDICTS.includes(status);
}

export const ProblemDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'description' | 'submissions' | 'discussions'>('description');

  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const autoSaveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSavedCodeRef = useRef<string>('');

  const { update: submissionUpdate, reset: resetSubmission } = useSubmissionSocket(activeSubmissionId);

  // ─── Problem query ────────────────────────────────────────────────────────
  const { data, isLoading, isError } = useQuery({
    queryKey: ['problem', id],
    queryFn: async () => {
      const response = await api.get(`/problems/${id}`);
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
    if (!data?.problem) return;
    // Priority: last submission code > saved draft > template
    if (data.userStatus?.code && !code) {
      setCode(data.userStatus.code);
      setLanguage(data.userStatus.language || 'javascript');
    } else if (!code) {
      setCode('// Write your code here\n');
    }
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Restore from saved draft when query loads ────────────────────────────
  useEffect(() => {
    if (savedCodeData && savedCodeData.code && !data?.userStatus?.code) {
      setCode(savedCodeData.code);
      lastSavedCodeRef.current = savedCodeData.code;
    }
  }, [savedCodeData]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // Also save when language changes (switching language = new draft slot)
  useEffect(() => {
    if (user && id && code && code !== '// Write your code here\n') {
      saveCode();
    }
  }, [language]); // eslint-disable-line react-hooks/exhaustive-deps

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
          })
          .catch(() => {
            setExecutionResult({ ...submissionUpdate });
            setIsExecuting(false);
            setActiveSubmissionId(null);
          });
      }
    } else {
      setExecutionResult({ status, isIntermediate: true });
    }
  }, [submissionUpdate, activeSubmissionId]);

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
        const response = await api.post('/submissions/submit', {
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
    <div style={{ display: 'flex', height: 'calc(100vh - 64px)', overflow: 'hidden' }}>
      
      {/* Left Panel: Description */}
      <div style={{ width: '40%', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
        <div className="tab-bar">
          <button className={`tab-btn ${activeTab === 'description' ? 'active' : ''}`} onClick={() => setActiveTab('description')}>Description</button>
          <button className={`tab-btn ${activeTab === 'discussions' ? 'active' : ''}`} onClick={() => setActiveTab('discussions')}>Discussions</button>
          <button className={`tab-btn ${activeTab === 'submissions' ? 'active' : ''}`} onClick={() => setActiveTab('submissions')}>Submissions</button>
        </div>
        <div className="pane-content" style={{ overflowY: 'auto' }}>
          {activeTab === 'description' && problem && <ProblemDescription problem={problem} />}
          {activeTab === 'discussions' && problem && <DiscussionsTab problemId={problem._id} />}
          {activeTab === 'submissions' && (
            <div style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
              Submission history will be displayed here.
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Editor & Terminal */}
      <div style={{ width: '60%', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
        
        {/* Toolbar */}
        <div className="flex-between" style={{ padding: '0.5rem 1rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
          <div className="flex-center" style={{ gap: '1rem' }}>
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)}
              style={{ padding: '0.5rem', background: 'var(--bg-secondary)', width: 'auto' }}
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="c">C</option>
            </select>
            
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
        <div style={{ flex: 6, overflow: 'hidden' }}>
          <CodeEditor code={code} language={language} onChange={setCode} />
        </div>

        {/* Terminal Area */}
        <div style={{ flex: 4, overflow: 'hidden' }}>
          <Terminal 
            executionResult={executionResult} 
            isExecuting={isExecuting} 
            code={code}
            language={language}
            problemDescription={data.problem.description}
            inputFormat={data.problem.input_form}
          />
        </div>
      </div>
    </div>
  );
};

export default ProblemDetailPage;

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';
import { useContestTimer } from '../../../hooks/useContestTimer';
import { useMyContestRegistration } from '../../../hooks/useMyContestRegistration';
import { useSubmissionSocket } from '../../../hooks/useSubmissionSocket';
import { CodeEditor } from '../../problems/components/CodeEditor';
import { getSocket } from '../../../lib/socket';
import {
  Trophy, Clock, AlertCircle, CheckCircle2, XCircle, Minus,
  Play, Send, ChevronRight, Medal, ArrowLeft, Lock,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

type ProblemStatus = 'solved' | 'wrong' | 'pending';

interface ProblemState {
  status: ProblemStatus;
  attempts: number;
}

// ─── Auto-save key ────────────────────────────────────────────────────────────

const arenaKey = (contestId: string) => `arena_${contestId}`;

function loadArenaState(contestId: string) {
  try {
    const raw = localStorage.getItem(arenaKey(contestId));
    if (!raw) return null;
    return JSON.parse(raw) as {
      problemId: string;
      language: string;
      code: Record<string, string>; // problemId → code
    };
  } catch {
    return null;
  }
}

function saveArenaState(contestId: string, state: { problemId: string; language: string; code: Record<string, string> }) {
  try {
    localStorage.setItem(arenaKey(contestId), JSON.stringify(state));
  } catch { /* storage full — ignore */ }
}

// ─── Leaderboard Row ─────────────────────────────────────────────────────────

const RANK_ICONS: Record<number, React.ReactNode> = {
  1: <Medal size={16} color="#f59e0b" />,
  2: <Medal size={16} color="#9ca3af" />,
  3: <Medal size={16} color="#cd7c3f" />,
};

interface LeaderboardEntry {
  userId: string | { _id: string };
  username: string;
  avatar?: string;
  solved: number;
  penalty: number;
  rank: number;
}

const LeaderboardRow: React.FC<{ entry: LeaderboardEntry; rank: number; isMe: boolean }> = ({ entry, rank, isMe }) => (
  <tr style={{
    borderBottom: '1px solid var(--border-color)',
    background: isMe ? 'rgba(99,102,241,0.1)' : 'transparent',
    transition: 'background 0.2s',
  }}>
    <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
      {RANK_ICONS[rank] ?? <span style={{ color: 'var(--text-muted)' }}>#{rank}</span>}
    </td>
    <td style={{ padding: '0.6rem 0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {entry.avatar
          ? <img src={entry.avatar} alt="" style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} />
          : <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
              {entry.username?.[0]?.toUpperCase()}
            </div>
        }
        <span style={{ fontWeight: isMe ? 700 : 400, color: isMe ? 'var(--accent-primary)' : 'inherit', fontSize: '0.88rem' }}>
          {entry.username}
        </span>
        {isMe && <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary)' }}>(you)</span>}
      </div>
    </td>
    <td style={{ padding: '0.6rem 0.5rem', fontWeight: 700, color: '#10b981', textAlign: 'center' }}>
      {entry.solved}
    </td>
    <td style={{ padding: '0.6rem 0.5rem', color: 'var(--text-secondary)', textAlign: 'center', fontSize: '0.85rem' }}>
      {entry.penalty}
    </td>
  </tr>
);

// ─── Verdict badge ────────────────────────────────────────────────────────────

const verdictColor: Record<string, string> = {
  ACCEPTED: '#10b981',
  WRONG_ANSWER: '#ef4444',
  TIME_LIMIT_EXCEEDED: '#f59e0b',
  MEMORY_LIMIT_EXCEEDED: '#f97316',
  RUNTIME_ERROR: '#8b5cf6',
  COMPILATION_ERROR: '#6b7280',
  INTERNAL_ERROR: '#6b7280',
  PENDING: '#6366f1',
};

const verdictLabel: Record<string, string> = {
  ACCEPTED: 'Accepted',
  WRONG_ANSWER: 'Wrong Answer',
  TIME_LIMIT_EXCEEDED: 'Time Limit',
  MEMORY_LIMIT_EXCEEDED: 'Memory Limit',
  RUNTIME_ERROR: 'Runtime Error',
  COMPILATION_ERROR: 'Compile Error',
  INTERNAL_ERROR: 'Internal Error',
  PENDING: 'Pending...',
};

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

// ─── ContestArenaPage ─────────────────────────────────────────────────────────

export const ContestArenaPage: React.FC = () => {
  const { id: contestId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // ── Restore autosave on mount ────────────────────────────────────────────
  const savedState = contestId ? loadArenaState(contestId) : null;

  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(savedState?.problemId ?? null);
  const [language, setLanguage] = useState(savedState?.language ?? 'javascript');
  const [codeMap, setCodeMap] = useState<Record<string, string>>(savedState?.code ?? {});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [executionResult, setExecutionResult] = useState<any>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
  const [contestEnded, setContestEnded] = useState(false);
  const [problemStates, setProblemStates] = useState<Record<string, ProblemState>>({});

  const autosaveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { update: submissionUpdate, reset: resetSubmission } = useSubmissionSocket(activeSubmissionId);

  // ── Queries ──────────────────────────────────────────────────────────────
  const { data: contest, isLoading: contestLoading } = useQuery({
    queryKey: ['contest', contestId],
    queryFn: async () => {
      const res = await api.get(`/contests/${contestId}`);
      return res.data.data;
    },
  });

  const { registered, loading: regLoading } = useMyContestRegistration(contestId);

  const { data: leaderboard, refetch: refetchLeaderboard } = useQuery({
    queryKey: ['contest-leaderboard', contestId],
    queryFn: async () => {
      const res = await api.get(`/contests/${contestId}/leaderboard`);
      return res.data.data as LeaderboardEntry[];
    },
    refetchInterval: contestEnded ? false : 30_000,
  });

  const { data: mySubmissions, refetch: refetchSubmissions } = useQuery({
    queryKey: ['contest-submissions', contestId],
    queryFn: async () => {
      const res = await api.get(`/contests/${contestId}/submissions`);
      return res.data.data as any[];
    },
    enabled: !!user && !!contestId,
  });

  // ── Timer ────────────────────────────────────────────────────────────────
  const timer = useContestTimer(contest?.endTime ?? null);

  // Mark as ended when timer expires
  useEffect(() => {
    if (timer.expired && contest?.status === 'active') {
      setContestEnded(true);
    }
  }, [timer.expired, contest?.status]);

  useEffect(() => {
    if (contest?.status === 'ended') setContestEnded(true);
  }, [contest?.status]);

  // ── Selected problem data ────────────────────────────────────────────────
  const selectedProblem = contest?.problemIds?.find((p: any) => p._id === selectedProblemId);
  const currentCode = codeMap[`${selectedProblemId}_${language}`] ?? codeMap[selectedProblemId ?? ''] ?? getTemplateForLanguage(selectedProblem, language);

  const handleCodeChange = useCallback((newCode: string) => {
    if (!selectedProblemId) return;
    setCodeMap((prev) => ({
      ...prev,
      [`${selectedProblemId}_${language}`]: newCode,
      [selectedProblemId]: newCode,
    }));
  }, [selectedProblemId, language]);

  // ── Autosave every 5 seconds ─────────────────────────────────────────────
  useEffect(() => {
    if (!contestId) return;
    if (autosaveRef.current) clearInterval(autosaveRef.current);
    autosaveRef.current = setInterval(() => {
      if (selectedProblemId) {
        saveArenaState(contestId, { problemId: selectedProblemId, language, code: codeMap });
      }
    }, 5_000);
    return () => { if (autosaveRef.current) clearInterval(autosaveRef.current); };
  }, [contestId, selectedProblemId, language, codeMap]);

  // ── Build problem status map from submissions ────────────────────────────
  useEffect(() => {
    if (!mySubmissions) return;
    const states: Record<string, ProblemState> = {};
    for (const sub of mySubmissions) {
      const pid = sub.problemId?.toString() ?? sub.problemId;
      if (!states[pid]) states[pid] = { status: 'pending', attempts: 0 };
      states[pid].attempts += 1;
      if (sub.verdict === 'ACCEPTED') states[pid].status = 'solved';
      else if (states[pid].status !== 'solved') states[pid].status = 'wrong';
    }
    setProblemStates(states);
  }, [mySubmissions]);

  const navigate = useNavigate();
  // ── Redirect to exact frontend like problems/id route in contest mode ────
  useEffect(() => {
    if (contest?.problemIds?.length > 0) {
      const targetId = selectedProblemId || contest.problemIds[0]._id;
      navigate(`/problems/${targetId}?contestId=${contestId}`, { replace: true });
    }
  }, [contest, selectedProblemId, contestId, navigate]);

  // ── Socket: join room + leaderboard_update + contest_ended ──────────────
  useEffect(() => {
    if (!contestId) return;
    const socket = getSocket();

    const joinRoom = () => {
      socket.emit('join_room', `contest_${contestId}`);
    };
    joinRoom();

    const handleLeaderboardUpdate = () => {
      refetchLeaderboard();
      refetchSubmissions();
    };
    const handleContestEnded = () => {
      setContestEnded(true);
      queryClient.invalidateQueries({ queryKey: ['contest', contestId] });
    };
    const handleReconnect = () => { joinRoom(); };

    socket.on('leaderboard_update', handleLeaderboardUpdate);
    socket.on('contest_ended', handleContestEnded);
    socket.on('connect', handleReconnect);

    return () => {
      socket.off('leaderboard_update', handleLeaderboardUpdate);
      socket.off('contest_ended', handleContestEnded);
      socket.off('connect', handleReconnect);
      socket.emit('leave_room', `contest_${contestId}`);
    };
  }, [contestId, refetchLeaderboard, refetchSubmissions, queryClient]);

  // ── Real-time submission result via socket ───────────────────────────────
  useEffect(() => {
    if (!submissionUpdate) return;
    const TERMINAL = ['ACCEPTED', 'WRONG_ANSWER', 'TIME_LIMIT_EXCEEDED', 'MEMORY_LIMIT_EXCEEDED', 'RUNTIME_ERROR', 'COMPILATION_ERROR', 'INTERNAL_ERROR'];
    if (TERMINAL.includes(submissionUpdate.status)) {
      setExecutionResult(submissionUpdate);
      setIsSubmitting(false);
      setActiveSubmissionId(null);
      refetchSubmissions();
      refetchLeaderboard();
    } else {
      setExecutionResult({ status: submissionUpdate.status, isIntermediate: true });
    }
  }, [submissionUpdate, refetchSubmissions, refetchLeaderboard]);

  // ── Run / Submit ─────────────────────────────────────────────────────────
  const handleRun = async () => {
    if (!selectedProblem || !user) return;
    setIsSubmitting(true);
    setExecutionResult(null);
    try {
      const res = await api.post('/execution/run', {
        code: currentCode,
        language,
        problemId: selectedProblem._id,
      });
      setExecutionResult(res.data);
    } catch (err: any) {
      setExecutionResult({ error: err.response?.data?.message ?? 'Run failed' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedProblem || !user || !contestId) return;
    setIsSubmitting(true);
    setExecutionResult({ status: 'PENDING', isIntermediate: true });
    resetSubmission();
    setActiveSubmissionId(null);
    try {
      const res = await api.post(`/contests/${contestId}/submit`, {
        code: currentCode,
        language,
        problemId: selectedProblem._id,
      });
      setActiveSubmissionId(res.data.submissionId);
    } catch (err: any) {
      setExecutionResult({ error: err.response?.data?.message ?? 'Submission failed' });
      setIsSubmitting(false);
    }
  };

  // ── Guards ───────────────────────────────────────────────────────────────
  if (contestLoading || regLoading) {
    return (
      <div className="flex-center" style={{ height: 'calc(100vh - 64px)' }}>
        <div className="animate-pulse" style={{ color: 'var(--text-muted)' }}>Loading arena...</div>
      </div>
    );
  }

  if (contest?.status === 'upcoming') {
    return (
      <div className="flex-center" style={{ height: 'calc(100vh - 64px)', flexDirection: 'column', gap: '1rem' }}>
        <AlertCircle size={48} color="var(--warning)" />
        <h2>Contest hasn't started yet</h2>
        <Link to={`/contests/${contestId}`} className="btn btn-secondary">← Back to Details</Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-center" style={{ height: 'calc(100vh - 64px)', flexDirection: 'column', gap: '1rem' }}>
        <Lock size={48} color="var(--text-muted)" />
        <h2>Authentication required</h2>
        <Link to="/login" className="btn btn-primary">Log in</Link>
      </div>
    );
  }

  if (!registered && !contestEnded) {
    return (
      <div className="flex-center" style={{ height: 'calc(100vh - 64px)', flexDirection: 'column', gap: '1rem' }}>
        <AlertCircle size={48} color="var(--warning)" />
        <h2>You're not registered</h2>
        <Link to={`/contests/${contestId}`} className="btn btn-primary">Register Now</Link>
      </div>
    );
  }

  const problems: any[] = contest?.problemIds ?? [];
  const myUserId = user?._id;
  const isReadOnly = contestEnded;

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)', overflow: 'hidden' }}>

      {/* ── Contest-ended banner ────────────────────────────────────────── */}
      {contestEnded && (
        <div style={{
          background: 'linear-gradient(90deg, rgba(239,68,68,0.15), rgba(239,68,68,0.05))',
          borderBottom: '1px solid rgba(239,68,68,0.3)',
          padding: '0.6rem 1.5rem',
          display: 'flex', alignItems: 'center', gap: '0.75rem',
          color: '#ef4444', fontWeight: 600, fontSize: '0.95rem',
          flexShrink: 0,
        }}>
          <AlertCircle size={18} />
          Contest has ended. The leaderboard is final. Editor is read-only.
        </div>
      )}

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 1rem', height: '48px', flexShrink: 0,
        borderBottom: '1px solid var(--border-color)',
        background: 'var(--bg-surface)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to={`/contests/${contestId}`} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)', fontSize: '0.85rem', textDecoration: 'none' }}>
            <ArrowLeft size={16} /> {contest?.title}
          </Link>
        </div>

        {/* Timer */}
        {!contestEnded && (
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '1.15rem', fontWeight: 700,
            color: timer.totalSeconds < 600 ? '#ef4444' : 'var(--text-primary)',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.25rem 0.75rem', borderRadius: '8px',
            background: timer.totalSeconds < 600 ? 'rgba(239,68,68,0.1)' : 'rgba(255,255,255,0.04)',
            transition: 'color 0.3s, background 0.3s',
          }}>
            <Clock size={16} /> {timer.formatted}
          </div>
        )}

        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {(contest?.scoringType ?? 'icpc').toUpperCase()} · {problems.length} problems
        </div>
      </div>

      {/* ── 3-column body ────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* ── LEFT: Problem list (25%) ─────────────────────────────────── */}
        <div style={{
          width: '220px', flexShrink: 0,
          borderRight: '1px solid var(--border-color)',
          display: 'flex', flexDirection: 'column',
          background: 'var(--bg-secondary)',
          overflowY: 'auto',
        }}>
          <div style={{ padding: '1rem 0.75rem', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid var(--border-color)' }}>
            Problems
          </div>
          {problems.map((p: any, idx: number) => {
            const state = problemStates[p._id] ?? { status: 'pending', attempts: 0 };
            const isSelected = p._id === selectedProblemId;
            return (
              <button
                key={p._id}
                onClick={() => setSelectedProblemId(p._id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.6rem',
                  padding: '0.75rem 0.75rem', border: 'none', cursor: 'pointer',
                  background: isSelected ? 'rgba(99,102,241,0.15)' : 'transparent',
                  borderLeft: `3px solid ${isSelected ? 'var(--accent-primary)' : 'transparent'}`,
                  textAlign: 'left', transition: 'background 0.15s',
                }}
              >
                {/* Status icon */}
                <span style={{ flexShrink: 0 }}>
                  {state.status === 'solved' ? <CheckCircle2 size={15} color="#10b981" /> :
                   state.status === 'wrong'  ? <XCircle size={15} color="#ef4444" /> :
                                               <Minus size={15} color="var(--text-muted)" />}
                </span>
                {/* Label */}
                <span style={{ fontSize: '0.85rem', fontWeight: isSelected ? 700 : 400, color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)', flex: 1 }}>
                  {String.fromCharCode(65 + idx)}. {p.title}
                </span>
                {isSelected && <ChevronRight size={14} color="var(--accent-primary)" />}
              </button>
            );
          })}
        </div>

        {/* ── CENTER: Problem statement + Editor (flex) ────────────────── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

          {selectedProblem ? (
            <>
              {/* Problem statement */}
              <div style={{
                flex: '0 0 auto', overflowY: 'auto', maxHeight: '35%',
                padding: '1rem 1.25rem', borderBottom: '1px solid var(--border-color)',
                background: 'var(--bg-primary)',
              }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  {String.fromCharCode(65 + problems.findIndex((p: any) => p._id === selectedProblemId))}. {selectedProblem.title}
                  <span style={{ marginLeft: '0.75rem', fontSize: '0.78rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '5px', background: `${difficultyColor[selectedProblem.difficulty] ?? '#888'}18`, color: difficultyColor[selectedProblem.difficulty] ?? 'var(--text-muted)' }}>
                    {selectedProblem.difficulty}
                  </span>
                </h2>
                {selectedProblem.description && (
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}
                    dangerouslySetInnerHTML={{ __html: selectedProblem.description }}
                  />
                )}
              </div>

              {/* Editor toolbar */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0.35rem 1rem', borderBottom: '1px solid var(--border-color)',
                background: 'var(--bg-surface)', flexShrink: 0,
              }}>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  disabled={isReadOnly}
                  style={{ padding: '0.3rem 0.6rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: 'var(--text-primary)', fontSize: '0.85rem' }}
                >
                  {['javascript', 'python', 'cpp', 'java', 'c', 'typescript', 'golang', 'rust', 'csharp'].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={handleRun}
                    disabled={isSubmitting || isReadOnly}
                    style={{ fontSize: '0.85rem', padding: '0.4rem 0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <Play size={14} /> Run
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handleSubmit}
                    disabled={isSubmitting || isReadOnly}
                    style={{ fontSize: '0.85rem', padding: '0.4rem 0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    <Send size={14} /> {isSubmitting ? 'Judging…' : 'Submit'}
                  </button>
                </div>
              </div>

              {/* CodeMirror editor */}
              <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
                {isReadOnly && (
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10, cursor: 'not-allowed' }} />
                )}
                <CodeEditor
                  code={currentCode}
                  language={language}
                  onChange={handleCodeChange}
                />
              </div>

              {/* Verdict / output panel */}
              {executionResult && (
                <div style={{
                  flexShrink: 0, padding: '0.75rem 1rem',
                  borderTop: '1px solid var(--border-color)',
                  background: 'var(--bg-secondary)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.85rem',
                  maxHeight: '140px', overflowY: 'auto',
                }}>
                  {executionResult.isIntermediate ? (
                    <div className="animate-pulse" style={{ color: 'var(--accent-primary)' }}>
                      {executionResult.status ?? 'Processing…'}
                    </div>
                  ) : executionResult.error ? (
                    <div style={{ color: '#ef4444' }}>{executionResult.error}</div>
                  ) : (
                    <div>
                      <span style={{
                        fontWeight: 700,
                        color: verdictColor[executionResult.status ?? executionResult.verdict ?? ''] ?? 'var(--text-primary)',
                      }}>
                        {verdictLabel[executionResult.status ?? executionResult.verdict ?? ''] ?? executionResult.status}
                      </span>
                      {executionResult.passedTestcases !== undefined && (
                        <span style={{ color: 'var(--text-muted)', marginLeft: '1rem' }}>
                          {executionResult.passedTestcases}/{executionResult.totalTestcases} tests passed
                        </span>
                      )}
                      {executionResult.runtimeMs !== undefined && (
                        <span style={{ color: 'var(--text-muted)', marginLeft: '1rem' }}>{executionResult.runtimeMs} ms</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex-center" style={{ flex: 1, color: 'var(--text-muted)' }}>
              Select a problem from the left panel to start coding.
            </div>
          )}
        </div>

        {/* ── RIGHT: Leaderboard + submission history (25%) ────────────── */}
        <div style={{
          width: '280px', flexShrink: 0,
          borderLeft: '1px solid var(--border-color)',
          display: 'flex', flexDirection: 'column',
          background: 'var(--bg-secondary)',
          overflowY: 'auto',
        }}>
          {/* Leaderboard */}
          <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Trophy size={14} color="#f59e0b" /> Leaderboard
            </div>
            {leaderboard && leaderboard.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    <th style={{ padding: '0.3rem 0.5rem', textAlign: 'left' }}>#</th>
                    <th style={{ padding: '0.3rem 0.5rem', textAlign: 'left' }}>User</th>
                    <th style={{ padding: '0.3rem 0.5rem', textAlign: 'center' }}>✓</th>
                    <th style={{ padding: '0.3rem 0.5rem', textAlign: 'center' }}>Pen</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((entry, index) => {
                    const uid = typeof entry.userId === 'object' ? (entry.userId as any)._id : entry.userId;
                    return (
                      <LeaderboardRow
                        key={uid}
                        entry={{ ...entry, userId: uid }}
                        rank={index + 1}
                        isMe={uid === myUserId}
                      />
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem 0', textAlign: 'center' }}>
                No submissions yet.
              </div>
            )}
          </div>

          {/* Submission history for selected problem */}
          <div style={{ padding: '0.75rem', flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
              My Submissions {selectedProblem ? `— ${selectedProblem.title}` : ''}
            </div>
            {mySubmissions
              ?.filter((s: any) => s.problemId?.toString() === selectedProblemId || s.problemId === selectedProblemId)
              .slice(0, 10)
              .map((sub: any, i: number) => (
                <div key={sub._id ?? i} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.8rem', color: verdictColor[sub.verdict ?? ''] ?? 'var(--text-muted)' }}>
                    {verdictLabel[sub.verdict ?? ''] ?? (sub.verdict ?? 'Pending')}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    {new Date(sub.submittedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            {(!mySubmissions || mySubmissions.filter((s: any) => s.problemId?.toString() === selectedProblemId || s.problemId === selectedProblemId).length === 0) && (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>No submissions for this problem.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Difficulty colors (local copy to avoid import cycle) ─────────────────────
const difficultyColor: Record<string, string> = {
  Easy: '#10b981',
  Medium: '#f59e0b',
  Hard: '#ef4444',
};

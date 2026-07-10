import React, { useState } from 'react';
import { Terminal as TerminalIcon, Sparkles } from 'lucide-react';
import { api } from '../../../lib/axios';
import { ErrorBoundary } from '../../../components/ErrorBoundary';

const safeString = (val: any): string => {
  if (val === null || val === undefined) return 'N/A';
  if (typeof val === 'object') {
    try { return JSON.stringify(val); } catch { return String(val); }
  }
  return String(val);
};

const renderFormattedInput = (inputVal: any) => {
  const strVal = safeString(inputVal);
  try {
    const parsed = typeof inputVal === 'string' ? JSON.parse(inputVal) : inputVal;
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.35rem' }}>
          {Object.entries(parsed).map(([key, val]) => (
            <div key={key} style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', background: 'var(--bg-secondary)', padding: '0.35rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.8rem' }}>{key} =</span>
              <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                {typeof val === 'object' ? JSON.stringify(val) : String(val)}
              </span>
            </div>
          ))}
        </div>
      );
    }
  } catch {
    // Not JSON object
  }
  return (
    <div style={{ background: 'var(--bg-secondary)', padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', marginTop: '0.35rem', display: 'inline-block', maxWidth: '100%', overflowX: 'auto' }}>
      {strVal}
    </div>
  );
};

const renderOutputBox = (val: any, isError = false) => (
  <div style={{
    background: isError ? 'rgba(239, 68, 68, 0.08)' : 'var(--bg-secondary)',
    padding: '0.4rem 0.75rem',
    borderRadius: '6px',
    border: `1px solid ${isError ? 'rgba(239, 68, 68, 0.3)' : 'var(--border-color)'}`,
    color: isError ? 'var(--error)' : 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: '0.85rem',
    marginTop: '0.35rem',
    display: 'inline-block',
    maxWidth: '100%',
    overflowX: 'auto',
    fontWeight: 500
  }}>
    {safeString(val)}
  </div>
);

const renderExecutionProgress = (statusString: string) => {
  const status = (statusString || 'PENDING').toUpperCase();
  
  const steps = [
    { key: 'PENDING', label: 'Queued in Sandbox', desc: 'Allocating container and preparing runtime...' },
    { key: 'COMPILING', label: 'Compiling Code', desc: 'Verifying syntax and generating build artifacts...' },
    { key: 'RUNNING', label: 'Running Test Cases', desc: 'Executing solution against problem test suites...' },
    { key: 'JUDGING', label: 'Judging & Verifying', desc: 'Comparing outputs and computing runtime metrics...' },
  ];

  let currentStepIdx = 0;
  if (status.includes('COMPIL')) currentStepIdx = 1;
  else if (status.includes('RUN')) currentStepIdx = 2;
  else if (status.includes('JUDG')) currentStepIdx = 3;

  return (
    <div className="flex-center animate-fade-in" style={{ padding: '2rem 1rem', flexDirection: 'column', gap: '1.5rem', textAlign: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        {steps.map((s, idx) => {
          const isActive = idx === currentStepIdx;
          const isDone = idx < currentStepIdx;
          return (
            <React.Fragment key={s.key}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '20px',
                background: isActive ? 'rgba(59, 130, 246, 0.15)' : isDone ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-surface)',
                border: `1px solid ${isActive ? 'var(--accent-primary)' : isDone ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color)'}`,
                color: isActive ? 'var(--accent-primary)' : isDone ? 'var(--success)' : 'var(--text-muted)',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.8rem',
                transition: 'all 0.3s ease',
                boxShadow: isActive ? '0 0 12px rgba(59, 130, 246, 0.2)' : 'none'
              }}>
                {isDone ? (
                  <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>✓</span>
                ) : isActive ? (
                  <span className="animate-spin" style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%' }} />
                ) : (
                  <span style={{ opacity: 0.5 }}>○</span>
                )}
                <span>{s.label}</span>
              </div>
              {idx < steps.length - 1 && (
                <div style={{ width: '16px', height: '2px', background: isDone ? 'var(--success)' : 'var(--border-color)', transition: 'background 0.3s ease' }} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div style={{ background: 'var(--bg-surface)', padding: '1rem 1.5rem', borderRadius: '10px', border: '1px solid var(--border-color)', maxWidth: '450px', width: '100%' }}>
        <h4 style={{ fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '0.35rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <span className="animate-spin" style={{ display: 'inline-block', width: '14px', height: '14px', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', borderRadius: '50%' }} />
          {steps[currentStepIdx].label}...
        </h4>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>
          {steps[currentStepIdx].desc}
        </p>
      </div>
    </div>
  );
};

interface Props {
  executionResult: any;
  isExecuting: boolean;
  code: string;
  language: string;
  problemDescription: string;
  inputFormat: string;
  isContestMode?: boolean;
}

export const Terminal: React.FC<Props> = ({ executionResult, isExecuting, code, language, problemDescription, inputFormat, isContestMode }) => {
  const [activeTab, setActiveTab] = useState<'output' | 'ai'>('output');
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const askAiQuickAction = async (action: 'review' | 'complexity') => {
    setIsAiLoading(true);
    setAiResponse('');
    try {
      const response = await api.post(`/ai/${action}`, {
        code,
        language,
      });
      setAiResponse(action === 'review' ? response.data.correctedCode : response.data.analysis);
    } catch (err: any) {
      setAiResponse(`Error: ${err.response?.data?.message || 'Failed to get AI response'}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const askAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;

    setIsAiLoading(true);
    try {
      const response = await api.post('/ai/hint', {
        code,
        language,
        problemDescription,
        inputFormat,
        query: aiQuery,
      });
      setAiResponse(response.data.suggestion);
    } catch (err: any) {
      setAiResponse(`Error: ${err.response?.data?.message || 'Failed to get AI response'}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <ErrorBoundary>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)' }}>
        {/* Terminal Header Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
          <button 
            onClick={() => setActiveTab('output')}
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: 'transparent', 
              border: 'none', 
              borderBottom: activeTab === 'output' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              color: activeTab === 'output' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 500
            }}
          >
            <TerminalIcon size={16} /> Output
          </button>
          {!isContestMode && (
            <button 
              onClick={() => setActiveTab('ai')}
              style={{ 
                padding: '0.75rem 1.5rem', 
                background: 'transparent', 
                border: 'none', 
                borderBottom: activeTab === 'ai' ? '2px solid var(--accent-secondary)' : '2px solid transparent',
                color: activeTab === 'ai' ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 500
              }}
            >
              <Sparkles size={16} /> Ask AI
            </button>
          )}
        </div>

        {/* Terminal Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', fontFamily: 'var(--font-mono)', fontSize: '0.875rem' }}>
          {activeTab === 'output' && (
            <div>
              {isExecuting || executionResult?.isIntermediate ? (
                renderExecutionProgress(executionResult?.status || 'PENDING')
              ) : !executionResult ? (
                <div style={{ color: 'var(--text-muted)' }}>Run your code to see the output here.</div>
              ) : !Array.isArray(executionResult.testCaseResults) ? (
                <div>
                  <h4 style={{ color: executionResult.submissionStatus === 'Solved' || executionResult.status === 'ACCEPTED' || executionResult.submissionStatus === 'ACCEPTED' ? 'var(--success)' : 'var(--error)', marginBottom: '1rem', fontSize: '1rem' }}>
                    Status: {safeString(executionResult.submissionStatus || executionResult.status || 'Completed')}
                  </h4>
                  
                  {executionResult.totalTestcases !== undefined && (
                    <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                      Testcases: <strong style={{ color: executionResult.passedTestcases === executionResult.totalTestcases ? 'var(--success)' : 'var(--warning)' }}>{executionResult.passedTestcases} / {executionResult.totalTestcases}</strong>
                    </div>
                  )}
                  
                  {(executionResult.runtimeMs !== undefined || executionResult.memoryKB !== undefined) && (
                    <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', color: 'var(--text-secondary)' }}>
                      {executionResult.runtimeMs !== undefined && <span>Runtime: <strong>{executionResult.runtimeMs} ms</strong></span>}
                      {executionResult.memoryKB !== undefined && <span>Memory: <strong>{(executionResult.memoryKB / 1024).toFixed(2)} MB</strong></span>}
                    </div>
                  )}

                  {executionResult.message || executionResult.error ? (
                    <div style={{ color: 'var(--error)', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                      {safeString(executionResult.message || executionResult.error)}
                    </div>
                  ) : (
                    <div style={{ color: 'var(--text-secondary)' }}>
                      <pre style={{ whiteSpace: 'pre-wrap' }}>{safeString(executionResult.compilationOutput || executionResult.error || executionResult)}</pre>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <h4 style={{ color: executionResult.submissionStatus === 'Solved' || executionResult.status === 'ACCEPTED' || executionResult.submissionStatus === 'ACCEPTED' ? 'var(--success)' : 'var(--error)', marginBottom: '1rem', fontSize: '1rem' }}>
                    Status: {safeString(executionResult.submissionStatus || executionResult.status)}
                  </h4>
                  
                  {(() => {
                    const passedCount = executionResult.testCaseResults.filter((tc: any) => tc.passed).length;
                    const totalCount = executionResult.testCaseResults.length;
                    let displayCases = executionResult.testCaseResults;
                    
                    if (displayCases.length > 5) {
                      const failedCases = displayCases.filter((tc: any) => !tc.passed);
                      if (failedCases.length > 0) {
                        displayCases = failedCases.slice(0, 3);
                      } else {
                        displayCases = displayCases.slice(0, 3);
                      }
                    }
                    
                    return (
                      <>
                        <div style={{ marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
                          Testcases Passed: <strong style={{ color: passedCount === totalCount ? 'var(--success)' : 'var(--warning)' }}>{passedCount} / {totalCount}</strong>
                          {executionResult.testCaseResults.length > 5 && <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem' }}>(Showing preview)</span>}
                        </div>
                        
                        {displayCases.map((tc: any, idx: number) => (
                          <div key={idx} style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem', background: 'var(--bg-surface)', borderRadius: '10px', border: '1px solid var(--border-color)', borderLeft: `4px solid ${tc.passed ? 'var(--success)' : 'var(--error)'}`, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.6rem' }}>
                              <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>Test Case {idx + 1}</span>
                              <span className={`badge ${tc.passed ? 'badge-success' : 'badge-error'}`} style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}>
                                {tc.passed ? 'Passed' : 'Failed'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                              <div>
                                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Input</span>
                                {renderFormattedInput(tc.input)}
                              </div>
                              <div>
                                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Expected Output</span>
                                <div>{renderOutputBox(tc.expectedOutput)}</div>
                              </div>
                              <div>
                                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 600 }}>Actual Output</span>
                                <div>{renderOutputBox(tc.actualOutput, !tc.passed)}</div>
                              </div>
                              {tc.error && (
                                <div style={{ color: 'var(--error)', marginTop: '0.25rem', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, marginBottom: '0.35rem' }}>Runtime Error / Message</div>
                                  <pre style={{ whiteSpace: 'pre-wrap', margin: 0, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{safeString(tc.error)}</pre>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {!isContestMode && activeTab === 'ai' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                <button 
                  onClick={() => askAiQuickAction('review')} 
                  disabled={isAiLoading || !code.trim()}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                >
                  Review My Code
                </button>
                <button 
                  onClick={() => askAiQuickAction('complexity')} 
                  disabled={isAiLoading || !code.trim()}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                >
                  Analyze Complexity
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
                {aiResponse ? (
                  <div style={{ padding: '1rem', background: 'var(--bg-surface)', borderRadius: '8px', border: '1px solid var(--accent-secondary)' }}>
                    {aiResponse}
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-muted)' }}>Ask AI for hints or explanations about your code or this problem.</div>
                )}
              </div>
              
              <form onSubmit={askAi} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Ask for a hint or explain an error..."
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  className="input-field"
                  style={{ flex: 1, background: 'var(--bg-surface)', fontFamily: 'var(--font-sans)' }}
                  disabled={isAiLoading}
                />
                <button type="submit" className="btn btn-primary" style={{ background: 'var(--accent-secondary)' }} disabled={isAiLoading || !aiQuery.trim()}>
                  {isAiLoading ? 'Thinking...' : 'Ask'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
};

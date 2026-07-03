import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';

interface Problem {
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description: string;
  examples: any[];
  constraints: any;
  hints?: string[];
  followUps?: string[];
}

interface Props {
  problem: Problem;
}

function parseExample(ex: any) {
  if (ex.input !== undefined && ex.output !== undefined) {
    return {
      input: String(ex.input || ''),
      output: String(ex.output || ''),
      explanation: String(ex.explanation || ''),
    };
  }
  const text = String(ex.exampleText || ex.example_text || '');
  if (!text) return { input: '', output: '', explanation: '' };

  let input = '';
  let output = '';
  let explanation = '';

  const inputMatch = text.match(/Input:\s*([\s\S]*?)(?=\n\s*Output:|$)/i);
  const outputMatch = text.match(/Output:\s*([\s\S]*?)(?=\n\s*Explanation:|$)/i);
  const expMatch = text.match(/Explanation:\s*([\s\S]*?)$/i);

  if (inputMatch) input = inputMatch[1].trim();
  if (outputMatch) output = outputMatch[1].trim();
  if (expMatch) explanation = expMatch[1].trim();

  if (!input && !output) {
    return { raw: text };
  }

  return { input, output, explanation };
}

export const ProblemDescription: React.FC<Props> = ({ problem }) => {
  const sanitizedDescription = useMemo(() => {
    if (!problem.description) return '';
    let desc = problem.description;
    // Remove dangling Example / Constraints headers at the end of the description string
    desc = desc.replace(/(?:<[^>]+>|\s)*(?:Example\s*\d*:|Constraints:|Follow\s*up:?)(?:<[^>]+>|\s)*(?=(?:<[^>]+>|\s)*(?:Example\s*\d*:|Constraints:|Follow\s*up:?|$))/gmi, '');
    return DOMPurify.sanitize(desc.trim(), { USE_PROFILES: { html: true } });
  }, [problem.description]);

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Easy': return 'var(--success)';
      case 'Medium': return 'var(--warning)';
      case 'Hard': return 'var(--error)';
      default: return 'var(--text-secondary)';
    }
  };

  return (
    <div style={{ padding: '1.5rem', overflowY: 'auto', height: '100%', color: 'var(--text-primary)' }}>
      <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>{problem.title}</h1>
      <div style={{ 
        display: 'inline-block', 
        padding: '0.25rem 0.75rem', 
        borderRadius: '9999px', 
        fontSize: '0.875rem', 
        fontWeight: 500,
        color: getDifficultyColor(problem.difficulty),
        backgroundColor: `color-mix(in srgb, ${getDifficultyColor(problem.difficulty)} 15%, transparent)`,
        marginBottom: '1.5rem'
      }}>
        {problem.difficulty}
      </div>

      <div
        style={{ lineHeight: 1.6, color: 'var(--text-primary)', marginBottom: '2rem', whiteSpace: 'pre-wrap' }}
        dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
      />

      {problem.examples && problem.examples.length > 0 && (
        <>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Examples</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            {problem.examples.map((ex: any, idx: number) => {
              const parsed = parseExample(ex);
              return (
                <div key={idx} style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.75rem', fontSize: '0.95rem' }}>
                    Example {ex.exampleNum || idx + 1}:
                  </div>
                  {parsed.raw ? (
                    <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '0.875rem', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>{parsed.raw}</pre>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      {parsed.input && (
                        <div>
                          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Input: </span>
                          <code style={{ fontFamily: 'var(--font-mono)', fontSize: '0.875rem', color: 'var(--text-primary)', background: 'var(--bg-surface)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>{parsed.input}</code>
                        </div>
                      )}
                      {parsed.output && (
                        <div>
                          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Output: </span>
                          <code style={{ fontFamily: 'var(--font-mono)', fontSize: '0.875rem', color: 'var(--text-primary)', background: 'var(--bg-surface)', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>{parsed.output}</code>
                        </div>
                      )}
                      {parsed.explanation && (
                        <div style={{ marginTop: '0.2rem' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Explanation: </span>
                          <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)', lineHeight: 1.5 }}>{parsed.explanation}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {ex.images && ex.images.length > 0 && (
                    <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {ex.images.map((img: string, i: number) => (
                        <img key={i} src={img} alt={`Example ${idx + 1}`} style={{ maxWidth: '100%', borderRadius: '4px', border: '1px solid var(--border-color)' }} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {problem.constraints && (
        <>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Constraints</h3>
          <ul style={{ background: 'var(--bg-secondary)', padding: '1rem 1rem 1rem 2rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'var(--font-mono)', fontSize: '0.875rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-primary)' }}>
            {Array.isArray(problem.constraints) ? (
              problem.constraints.map((c: string, idx: number) => (
                <li key={idx} style={{ lineHeight: 1.5 }}>
                  <span dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(c) }} />
                </li>
              ))
            ) : (
              <li style={{ lineHeight: 1.5 }}>{String(problem.constraints || '')}</li>
            )}
          </ul>
        </>
      )}

      {problem.hints && problem.hints.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Hints</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {problem.hints.map((hint: string, idx: number) => (
              <details key={idx} style={{ background: 'var(--bg-secondary)', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)', cursor: 'pointer' }}>
                <summary style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Hint {idx + 1}</summary>
                <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', lineHeight: 1.5, color: 'var(--text-primary)' }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(hint) }} />
              </details>
            ))}
          </div>
        </div>
      )}

      {problem.followUps && problem.followUps.length > 0 && (
        <div style={{ marginTop: '2rem', marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Follow Up</h3>
          <ul style={{ background: 'var(--bg-secondary)', padding: '1rem 1rem 1rem 2rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.875rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--text-primary)' }}>
            {problem.followUps.map((fu: string, idx: number) => (
              <li key={idx} style={{ lineHeight: 1.5 }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(fu) }} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};


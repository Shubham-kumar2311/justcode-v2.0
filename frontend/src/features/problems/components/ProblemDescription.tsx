import React, { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { CheckCircle2 } from 'lucide-react';

interface Problem {
  id?: number;
  frontendId?: number;
  frontend_id?: number;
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
  isSolved?: boolean;
  isContestMode?: boolean;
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

function formatAlgorithmicText(text: string): string {
  if (!text) return '';
  let str = text;

  // 1. Explicit caret notation a^b -> a<sup>b</sup>
  str = str.replace(/([a-zA-Z0-9_-]+)\s*\^\s*(-?[a-zA-Z0-9_-]+)/g, '$1<sup>$2</sup>');

  // 2. Common LeetCode power of 10 flattened exponents (104, 105, 106... 1018, -109, etc.)
  str = str.replace(/\b(-?10)([4-9]|1[0-8])\b/g, '$1<sup>$2</sup>');
  str = str.replace(/\b(-?10)-([1-9]|1[0-8])\b/g, '$1<sup>-$2</sup>');

  // 3. Powers of 2 (e.g., 231 -> 2^31, 232 -> 2^32, 263 -> 2^63)
  str = str.replace(/\b(-?2)(31|32|63|64)\b/g, '$1<sup>$2</sup>');

  // 4. Big-O notation with flattened exponents (O(n2), O(n3), O(2n))
  str = str.replace(/\bO\(([a-zA-Z]+)2\)/gi, 'O($1<sup>2</sup>)');
  str = str.replace(/\bO\(([a-zA-Z]+)3\)/gi, 'O($1<sup>3</sup>)');
  str = str.replace(/\bO\(2([a-zA-Z]+)\)/gi, 'O(2<sup>$1</sup>)');

  // 5. Common LeetCode index/variable subscripts (starti, endi, numsi, vali, etc.)
  str = str.replace(/\b(start|end|nums|val|ans|arr|row|col|point|interval|node|edge|key|query|word|string|num|char|len|sum|count|index|pos|max|min|left|right|top|bottom)([ijk])\b/gi, '$1<sub>$2</sub>');

  // 6. Subscripts with underscores (e.g. start_i, nums_i, a_i, x_i)
  str = str.replace(/\b([a-zA-Z]+)_([ijk0-9]+)\b/g, '$1<sub>$2</sub>');

  return str;
}

export const ProblemDescription: React.FC<Props> = ({ problem, isSolved, isContestMode }) => {
  const sanitizedDescription = useMemo(() => {
    if (!problem.description) return '';
    let desc = problem.description;
    // Remove dangling Example / Constraints headers at the end of the description string
    desc = desc.replace(/(?:<[^>]+>|\s)*(?:Example\s*\d*:|Constraints:|Follow\s*up:?)(?:<[^>]+>|\s)*(?=(?:<[^>]+>|\s)*(?:Example\s*\d*:|Constraints:|Follow\s*up:?|$))/gmi, '');
    desc = formatAlgorithmicText(desc);
    return DOMPurify.sanitize(desc.trim(), { USE_PROFILES: { html: true }, ADD_TAGS: ['sup', 'sub'] });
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
      <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
        {(problem.frontendId ?? problem.id ?? problem.frontend_id) ? `${problem.frontendId ?? problem.id ?? problem.frontend_id}. ` : ''}{problem.title}
        {isSolved && <CheckCircle2 size={24} color="var(--success)" style={{ display: 'inline', marginLeft: '12px', verticalAlign: 'text-bottom' }} />}
      </h1>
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
                    <pre
                      style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '0.875rem', whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}
                      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(formatAlgorithmicText(parsed.raw), { ADD_TAGS: ['sup', 'sub'] }) }}
                    />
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
                          <span
                            style={{ fontSize: '0.875rem', color: 'var(--text-primary)', lineHeight: 1.5 }}
                            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(formatAlgorithmicText(parsed.explanation), { ADD_TAGS: ['sup', 'sub'] }) }}
                          />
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
                  <span dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(formatAlgorithmicText(c), { ADD_TAGS: ['sup', 'sub'] }) }} />
                </li>
              ))
            ) : (
              <li style={{ lineHeight: 1.5 }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(formatAlgorithmicText(String(problem.constraints || '')), { ADD_TAGS: ['sup', 'sub'] }) }} />
            )}
          </ul>
        </>
      )}

      {!isContestMode && problem.hints && problem.hints.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Hints</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {problem.hints.map((hint: string, idx: number) => (
              <details key={idx} style={{ background: 'var(--bg-secondary)', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid var(--border-color)', cursor: 'pointer' }}>
                <summary style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Hint {idx + 1}</summary>
                <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', lineHeight: 1.5, color: 'var(--text-primary)' }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(formatAlgorithmicText(hint), { ADD_TAGS: ['sup', 'sub'] }) }} />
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
              <li key={idx} style={{ lineHeight: 1.5 }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(formatAlgorithmicText(fu), { ADD_TAGS: ['sup', 'sub'] }) }} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};


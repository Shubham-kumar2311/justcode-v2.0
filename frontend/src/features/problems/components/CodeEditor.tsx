import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/axios';
import { useAuth } from '../../../context/AuthContext';

interface Props {
  code: string;
  language: string;
  onChange: (value: string) => void;
}

export const CodeEditor: React.FC<Props> = ({ code, language, onChange }) => {
  const { user } = useAuth();
  
  const { data: settings } = useQuery({
    queryKey: ['user-settings'],
    queryFn: async () => {
      const res = await api.get('/users/settings');
      return res.data.data;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000 // Cache for 5 mins
  });

  const fontSize = settings?.editorFontSize || 14;

  const getLanguageExtension = () => {
    switch (language) {
      case 'javascript': return [javascript()];
      case 'python': return [python()];
      case 'cpp':
      case 'c': return [cpp()];
      case 'java': return [java()];
      default: return [javascript()];
    }
  };

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
      <CodeMirror
        value={code}
        height="100%"
        theme={vscodeDark}
        extensions={getLanguageExtension()}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: true,
          bracketMatching: true,
          autocompletion: true,
          tabSize: settings?.editorTabSize || 2
        }}
        style={{ flex: 1, overflow: 'auto', minHeight: 0, height: '100%', fontSize: `${fontSize}px`, fontFamily: 'var(--font-mono)' }}
      />
    </div>
  );
};

import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { cpp } from '@codemirror/lang-cpp';
import { useYjsEditor } from '../hooks/useYjsEditor';
import { useAuth } from '../../../context/AuthContext';

interface RoomEditorProps {
  roomId: string;
  language: string;
  isReadOnly: boolean;
  onCodeChange?: (code: string) => void;
}

export const RoomEditor: React.FC<RoomEditorProps> = ({ roomId, language, isReadOnly, onCodeChange }) => {
  const { user } = useAuth();
  const { ytext, yjsExtension } = useYjsEditor(roomId, user, isReadOnly);

  React.useEffect(() => {
    if (!ytext) return;
    const observer = () => {
      if (onCodeChange) onCodeChange(ytext.toString());
    };
    ytext.observe(observer);
    if (onCodeChange) onCodeChange(ytext.toString());
    return () => {
      ytext.unobserve(observer);
    };
  }, [ytext, onCodeChange]);

  const getLanguageExtension = () => {

    switch (language) {
      case 'javascript':
      case 'typescript':
        return javascript();
      case 'python':
        return python();
      case 'cpp':
      case 'c':
        return cpp();
      default:
        return javascript();
    }
  };

  return (
    <div style={{ width: '100%', height: '100%', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative', background: 'var(--bg-primary)' }}>
      {isReadOnly && (
        <div style={{ position: 'absolute', top: 0, right: 0, zIndex: 10, padding: '0.5rem', pointerEvents: 'none' }}>
          <span style={{ backgroundColor: 'var(--error)', color: 'white', fontSize: '0.75rem', padding: '0.25rem 0.5rem', borderRadius: '4px', boxShadow: 'var(--shadow-md)' }}>Read Only</span>
        </div>
      )}
      <CodeMirror
        style={{ flex: 1, fontSize: '1rem', overflowY: 'auto' }}
        height="100%"
        theme="dark"
        extensions={[
          getLanguageExtension(),
          ...(Array.isArray(yjsExtension) ? yjsExtension : [yjsExtension]), // Yjs collaboration binding
        ]}
        readOnly={isReadOnly}
        onChange={(val) => {
          if (onCodeChange) onCodeChange(val);
        }}
      />
    </div>
  );
};

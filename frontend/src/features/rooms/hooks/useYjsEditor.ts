import { useEffect, useState, useRef } from 'react';
import * as Y from 'yjs';
import { yCollab } from 'y-codemirror.next';
import { roomSocket } from '../../../lib/roomSocket';

export const useYjsEditor = (roomId: string, currentUser: any, isReadOnly: boolean = false) => {
  const [doc] = useState(() => new Y.Doc());
  const [provider, setProvider] = useState<any>(null);
  const awarenessRef = useRef<any>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!roomId || !currentUser) return;

    let cancelled = false;

    import('y-protocols/awareness').then((awarenessProtocol) => {
      if (cancelled) return;

      const awareness = new awarenessProtocol.Awareness(doc);
      awareness.setLocalStateField('user', {
        name: currentUser.username,
        color: `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`,
        colorLight: '#fff',
      });
      awarenessRef.current = awareness;

      // ── 1. Document update handler ──────────────────────────────
      const handleUpdate = (update: Uint8Array, origin: any) => {
        if (origin !== 'socket') {
          roomSocket.emitNoAck('editor-update', Array.from(update));
        }
      };
      doc.on('update', handleUpdate);

      // ── 2. Receive remote updates ───────────────────────────────
      const handleSocketUpdate = (update: number[] | Uint8Array) => {
        const uint8 = update instanceof Uint8Array ? update : new Uint8Array(update as number[]);
        Y.applyUpdate(doc, uint8, 'socket');
      };
      roomSocket.on('editor-update', handleSocketUpdate);

      // ── 3. Perform sync AFTER socket has joined or reconnected ──
      const performSync = () => {
        const sv = Y.encodeStateVector(doc);
        roomSocket.emit('sync-step-1', Array.from(sv))
          .then((res: any) => {
            if (res?.success && res.update) {
              Y.applyUpdate(doc, new Uint8Array(res.update as number[]), 'socket');
            }
          })
          .catch(() => {/* room may not have any state yet, ignore */});
      };

      const syncTimeout = setTimeout(performSync, 300);
      window.addEventListener('room-session-restored', performSync);

      // ── 4. Awareness (cursors) ──────────────────────────────────
      const handleAwarenessUpdate = ({ added, updated, removed }: any, origin: any) => {
        if (origin !== 'socket') {
          const upd = awarenessProtocol.encodeAwarenessUpdate(
            awareness,
            (added as number[]).concat(updated, removed)
          );
          roomSocket.emitNoAck('cursor-update', Array.from(upd));
        }
      };
      awareness.on('update', handleAwarenessUpdate);

      roomSocket.on('cursor-update', (data: any) => {
        if (data?.cursor) {
          awarenessProtocol.applyAwarenessUpdate(
            awareness,
            new Uint8Array(data.cursor instanceof Uint8Array ? data.cursor : (data.cursor as number[])),
            'socket'
          );
        }
      });

      // ── 5. Snapshot restore ─────────────────────────────────────
      roomSocket.on('snapshot-restored', (data: any) => {
        const ytext = doc.getText('codemirror');
        doc.transact(() => {
          ytext.delete(0, ytext.length);
          ytext.insert(0, data.content);
        }, 'socket');
      });

      setProvider({ awareness });

      cleanupRef.current = () => {
        clearTimeout(syncTimeout);
        window.removeEventListener('room-session-restored', performSync);
        doc.off('update', handleUpdate);
        roomSocket.off('editor-update', handleSocketUpdate);
        roomSocket.off('cursor-update');
        roomSocket.off('snapshot-restored');
        awareness.destroy();
      };
    });

    return () => {
      cancelled = true;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [roomId, currentUser, doc]);

  const yjsExtension = provider && !isReadOnly
    ? yCollab(doc.getText('codemirror'), provider.awareness)
    : [];

  return {
    doc,
    ytext: doc.getText('codemirror'),
    yjsExtension,
    awareness: awarenessRef.current,
  };
};

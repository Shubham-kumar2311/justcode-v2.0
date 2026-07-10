import React from 'react';

// STUBS for Voice & Screen Share features
// These represent the UI placeholders for WebRTC integration

export const VoiceChatStub: React.FC = () => {
  return (
    <div className="p-2 border rounded bg-muted/50 text-xs text-muted-foreground flex items-center justify-center gap-2">
      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
      Voice Chat (Coming Soon)
    </div>
  );
};

export const ScreenShareStub: React.FC = () => {
  return (
    <div className="p-2 border rounded bg-muted/50 text-xs text-muted-foreground flex items-center justify-center gap-2">
      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
      Screen Share (Coming Soon)
    </div>
  );
};

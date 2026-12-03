import { useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { GeminiChatPanel } from './GeminiChatPanel';

export function ChatWidget() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[calc(100vw-2.5rem)] sm:w-[400px] shadow-2xl rounded-xl">
          <GeminiChatPanel compact />
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close AI Chatbot' : 'Open AI Chatbot'}
        className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#1b6b3a] transition-all"
      >
        {open ? (
          <>
            <X className="h-4 w-4" />
            <span>Close AI</span>
          </>
        ) : (
          <>
            <MessageSquare className="h-4 w-4 text-amberaccent" />
            <span>Ask MandiMitra AI</span>
          </>
        )}
      </button>
    </div>
  );
}

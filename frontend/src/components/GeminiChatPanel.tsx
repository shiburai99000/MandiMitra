import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  KeyRound,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import type { ChatMessage } from '../types';

interface GeminiChatPanelProps {
  compact?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Which mandi has the highest price for Wheat today?',
  'Should I sell Tomato now or wait? Explain the risks.',
  'Compare Azadpur Mandi and Khanna Mandi transport & storage costs.',
  'How do I calculate net profit for 25 quintals of Onion?',
];

const SESSION_KEY_STORAGE = 'mandimitra_gemini_api_key';

export function GeminiChatPanel({ compact = false }: GeminiChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: 'Namaste! I am MandiMitra AI, powered by Gemini. Ask me about today’s mandi prices, transport & storage costs, or whether to sell now or wait.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(null);
  const [modelName, setModelName] = useState('gemini-4-hydrogen');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [sessionApiKey, setSessionApiKey] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    api
      .getChatStatus()
      .then((res) => {
        setServerConfigured(res.configured);
        if (res.model) setModelName(res.model);
        if (!res.configured && !sessionApiKey) {
          setShowKeyInput(true);
        }
      })
      .catch(() => {
        // Ignore status check errors; chat endpoint will report details
      });
  }, [sessionApiKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSaveSessionKey = (key: string) => {
    const trimmed = key.trim();
    setSessionApiKey(trimmed);
    try {
      if (trimmed) {
        sessionStorage.setItem(SESSION_KEY_STORAGE, trimmed);
      } else {
        sessionStorage.removeItem(SESSION_KEY_STORAGE);
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleReset = () => {
    setInteractionId(null);
    setError(null);
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        text: 'Started a fresh conversation. What would you like to know about today’s mandi prices?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await api.sendChatMessage({
        message: trimmed,
        previous_interaction_id: interactionId,
        api_key: sessionApiKey || undefined,
      });

      setInteractionId(res.interaction_id);
      if (res.model) setModelName(res.model);

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reach Gemini AI.';
      setError(msg);
      if (msg.toLowerCase().includes('gemini_api_key')) {
        setShowKeyInput(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`flex flex-col rounded-xl border border-stone-200 bg-white shadow-sm overflow-hidden ${
        compact ? 'h-[500px]' : 'h-[calc(100vh-11rem)] min-h-[520px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-stone-200 bg-forest px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <Sparkles className="h-4 w-4 text-amberaccent" />
          </div>
          <div>
            <div className="text-sm font-semibold">MandiMitra AI Assistant</div>
            <div className="text-[11px] text-emerald-100/85">
              Powered by Gemini ({modelName})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowKeyInput((v) => !v)}
            title="Configure Gemini API Key"
            className="rounded-md p-1.5 text-emerald-100 hover:bg-white/15 hover:text-white transition-colors"
          >
            <KeyRound className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="New Conversation"
            className="rounded-md p-1.5 text-emerald-100 hover:bg-white/15 hover:text-white transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Optional API Key Drawer */}
      {showKeyInput && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">
              {serverConfigured
                ? 'Server GEMINI_API_KEY is configured. Optional session override:'
                : 'Enter your Gemini API key for this browser session (or set GEMINI_API_KEY in backend/.env):'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={sessionApiKey}
              onChange={(e) => handleSaveSessionKey(e.target.value)}
              placeholder="Paste AIza... Gemini API key"
              className="flex-1 rounded-md border border-amber-300 bg-white px-2.5 py-1.5 text-xs text-charcoal focus:border-forest focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKeyInput(false)}
              className="rounded-md bg-forest px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1b6b3a]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto bg-[#F8FAF7] p-4 space-y-4">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  isUser ? 'bg-agri text-white' : 'bg-forest text-white'
                }`}
              >
                {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
              </div>
              <div
                className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${
                  isUser
                    ? 'bg-forest text-white rounded-tr-none'
                    : 'bg-white border border-stone-200 text-charcoal rounded-tl-none'
                }`}
              >
                <div>{m.text}</div>
                <div
                  className={`mt-1 text-[10px] ${
                    isUser ? 'text-emerald-100/75 text-right' : 'text-stone-400'
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-white">
              <Bot className="h-3.5 w-3.5" />
            </div>
            <div className="rounded-xl rounded-tl-none border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-500 shadow-sm">
              Thinking...
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {messages.length <= 1 && !loading && (
          <div className="pt-2 space-y-2">
            <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
              Try asking
            </div>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs text-charcoal hover:border-agri hover:text-forest transition-colors text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="border-t border-stone-200 bg-white p-3 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about crop prices, mandis, or selling advice..."
          disabled={loading}
          className="flex-1 rounded-lg border border-stone-200 bg-[#F8FAF7] px-3.5 py-2 text-sm text-charcoal placeholder:text-stone-400 focus:border-agri focus:bg-white focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-2 text-sm font-medium text-white hover:bg-[#1b6b3a] disabled:opacity-50 transition-colors"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
